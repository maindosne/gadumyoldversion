/**
 * protocol.js - Parser/serializer binarny protokołu Gadu-Gadu
 * Działa w czystym JavaScript (bez Node.js Buffer)
 */

// Stałe typów pakietów
const PacketType = {
    GG_WELCOME: 0x0001,
    GG_LOGIN70: 0x0019,
    GG_SEND_MSG: 0x000b,
    GG_RECV_MSG: 0x000a,
    GG_PING: 0x0008
};

// Pomocnicze funkcje dla bajtów (emulacja Buffer)
class ByteBuffer {
    constructor(data) {
        this.data = data instanceof Uint8Array ? data : new Uint8Array(data || 0);
        this.position = 0;
    }

    static alloc(size) {
        return new ByteBuffer(new Uint8Array(size));
    }

    static concat(buffers) {
        let totalLength = 0;
        buffers.forEach(b => totalLength += b.data.length);
        const result = new Uint8Array(totalLength);
        let offset = 0;
        buffers.forEach(b => {
            result.set(b.data, offset);
            offset += b.data.length;
        });
        return new ByteBuffer(result);
    }

    writeUInt32LE(value, offset) {
        this.data[offset] = value & 0xFF;
        this.data[offset + 1] = (value >> 8) & 0xFF;
        this.data[offset + 2] = (value >> 16) & 0xFF;
        this.data[offset + 3] = (value >> 24) & 0xFF;
    }

    readUInt32LE(offset) {
        return this.data[offset] | 
               (this.data[offset + 1] << 8) | 
               (this.data[offset + 2] << 16) | 
               (this.data[offset + 3] << 24);
    }

    writeUInt16LE(value, offset) {
        this.data[offset] = value & 0xFF;
        this.data[offset + 1] = (value >> 8) & 0xFF;
    }

    readUInt16LE(offset) {
        return this.data[offset] | (this.data[offset + 1] << 8);
    }

    writeUInt8(value, offset) {
        this.data[offset] = value & 0xFF;
    }

    readUInt8(offset) {
        return this.data[offset];
    }

    slice(start, end) {
        return new ByteBuffer(this.data.slice(start, end));
    }

    copy(target, targetStart, sourceStart, sourceEnd) {
        target.data.set(this.data.slice(sourceStart || 0, sourceEnd), targetStart || 0);
    }

    get length() {
        return this.data.length;
    }

    indexOf(byte) {
        return this.data.indexOf(byte);
    }

    toUint8Array() {
        return this.data;
    }
}

// Serializacja pakietu
function serializePacket(type, payload) {
    const header = ByteBuffer.alloc(8);
    header.writeUInt32LE(type, 0);
    header.writeUInt32LE(payload.length, 4);
    return ByteBuffer.concat([header, payload]);
}

// Parsowanie pakietu
function parsePacket(buffer) {
    if (buffer.length < 8) throw new Error('Packet too small');
    
    const type = buffer.readUInt32LE(0);
    const payloadLength = buffer.readUInt32LE(4);
    
    if (buffer.length < 8 + payloadLength) throw new Error('Payload truncated');
    
    const payload = buffer.slice(8, 8 + payloadLength);
    
    return { type, payloadLength, payload };
}

// Tworzenie pakietu powitalnego
function createWelcomePacket(seed) {
    const payload = ByteBuffer.alloc(4);
    payload.writeUInt32LE(seed, 0);
    return serializePacket(PacketType.GG_WELCOME, payload);
}

// Tworzenie pakietu logowania
function createLogin70Packet(uin, hash, status, version, localIp, localPort, 
                              externalIp, externalPort, imageSize, unknown2, description) {
    // Konwersja opisu do Windows-1250 (uproszczona - UTF-8 w praktyce)
    const encoder = new TextEncoder();
    const descBytes = encoder.encode(description + '\0');
    
    const totalLength = 46 + descBytes.length;
    const buf = ByteBuffer.alloc(totalLength);
    let offset = 0;
    
    buf.writeUInt32LE(uin, offset); offset += 4;
    
    // Kopiuj hash (20 bajtów)
    if (hash instanceof Uint8Array) {
        buf.data.set(hash.slice(0, 20), offset);
    }
    offset += 20;
    
    buf.writeUInt32LE(status, offset); offset += 4;
    buf.writeUInt32LE(version, offset); offset += 4;
    buf.writeUInt32LE(localIp, offset); offset += 4;
    buf.writeUInt16LE(localPort, offset); offset += 2;
    buf.writeUInt32LE(externalIp, offset); offset += 4;
    buf.writeUInt16LE(externalPort, offset); offset += 2;
    buf.writeUInt8(imageSize, offset); offset += 1;
    buf.writeUInt8(unknown2, offset); offset += 1;
    
    buf.data.set(descBytes, offset);
    
    return serializePacket(PacketType.GG_LOGIN70, buf);
}

// Tworzenie pakietu wiadomości
function createMessagePacket(sender, recipient, flags, content) {
    const encoder = new TextEncoder();
    const msgBytes = encoder.encode(content + '\0');
    
    const totalLength = 12 + msgBytes.length;
    const buf = ByteBuffer.alloc(totalLength);
    
    buf.writeUInt32LE(sender, 0);
    buf.writeUInt32LE(recipient, 4);
    buf.writeUInt32LE(flags, 8);
    buf.data.set(msgBytes, 12);
    
    return serializePacket(PacketType.GG_SEND_MSG, buf);
}

// Tworzenie pakietu PING
function createPingPacket() {
    return serializePacket(PacketType.GG_PING, ByteBuffer.alloc(0));
}

// Parsowanie wiadomości
function parseMessagePayload(payload) {
    if (payload.length < 12) throw new Error('Message too short');
    
    const sender = payload.readUInt32LE(0);
    const recipient = payload.readUInt32LE(4);
    const flags = payload.readUInt32LE(8);
    
    const decoder = new TextDecoder('utf-8');
    const msgBytes = payload.data.slice(12);
    const nullIndex = msgBytes.indexOf(0);
    const content = decoder.decode(msgBytes.slice(0, nullIndex >= 0 ? nullIndex : msgBytes.length));
    
    return { sender, recipient, flags, content };
}

// Obliczanie SHA-1 (używa Web Crypto API)
async function calculateSHA1(input) {
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-1', data);
    return new Uint8Array(hashBuffer);
}