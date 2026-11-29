/**
 * Split plain text into chunks (one non-empty line = one chunk).
 * @param {string} text
 * @returns {string[]}
 */
export const chunkText = (text) => {
  const lines = text.split('\n'); // splits the texts by a new line
  const chunks = []; // Array storage for splited texts (chunked)

  for (const line of lines) { // for...of loop
    const trimmedLine = line.trim();

    if (trimmedLine.length > 0) {
      chunks.push(trimmedLine);
    }
  }

  return chunks;
};
