const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** A largura e a altura de um PNG ou de um JPEG, lidas do começo do arquivo. null se ele não for nenhum dos dois. */
export function medidasDaImagem(bytes: Buffer): [largura: number, altura: number] | null {
  if (bytes.length >= 24 && bytes.subarray(0, 8).equals(PNG)) return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8) return null;
  // O JPEG é uma fila de blocos, cada um com o seu tamanho. As medidas ficam no do quadro (SOF).
  for (let inicio = 2; inicio + 9 <= bytes.length && bytes[inicio] === 0xff; inicio += 2 + bytes.readUInt16BE(inicio + 2)) {
    const marcador = bytes[inicio + 1];
    // De C0 a CF, menos as tabelas de Huffman (C4), a reserva (C8) e a aritmética (CC).
    if (marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)) {
      return [bytes.readUInt16BE(inicio + 7), bytes.readUInt16BE(inicio + 5)];
    }
  }
  return null;
}
