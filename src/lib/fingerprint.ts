/** SHA-256 of a file, hex. Same algorithm File Fingerprint uses, so hashes line up. */
export async function sha256File(file: Blob): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
