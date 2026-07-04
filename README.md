# ByteShrink - Lossless Huffman File Compression

ByteShrink is an elegant, fast, and lossless file compression and decompression utility built using **Huffman Encoding**. The project includes a standalone Node.js CLI utility and a responsive web-based user interface that performs all compression and decompression client-side in the browser.

## Screenshots

### Step 1: Select Your File
![Step 1 - Select Your File](./assets/step1_select_file.png)

### Step 2: Choose Operation
![Step 2 - Choose Operation](./assets/step2_choose_operation.png)

### Step 3: Download Output & Statistics
![Step 3 - Download Output](./assets/step3_download.png)

---

## Project Structure & File Details

```
text-file-compression/
├── index.html                  # HTML structure for the ByteShrink web interface
├── style.css                   # Premium dark mode styling & animations
├── app.js                      # Client-side Huffman engine & web event handler
├── huffman.js                  # Standalone Node.js CLI encoder/decoder tool
├── input.txt                   # Sample input text file for testing
└── README.md                   # Project documentation (this file)
```

### File Details
* **[index.html](./index.html)**: Builds the progressive 3-step UI interface for selecting files, choosing operations, and downloading outputs. Also includes a details modal.
* **[style.css](./style.css)**: Implements a premium responsive dark mode stylesheet utilizing radial gradients, card panels, bounce loading dots, rotating gears, and custom scrollbars.
* **[app.js](./app.js)**: Runs in-browser Huffman compression and decompression algorithms. Reads files as `ArrayBuffer` via `FileReader`, performs bit-packing, calculates size stats, and initiates native browser downloads.
* **[huffman.js](./huffman.js)**: A single JavaScript CLI script that performs Huffman encoding and decoding locally. Uses Node.js ES modules.

---

## Implementation Details

### The Huffman Algorithm
1. **Frequency Analysis**: Counts the occurrences of each byte value in the file buffer.
2. **Min-Heap Construction**: Pushes leaf nodes (representing characters and counts) into a binary min-heap.
3. **Tree Merging**: Repeatedly pops the two smallest nodes, merges them into a parent node containing the sum of their counts, and pushes the parent back until a single root remains.
4. **Prefix Code Generation**: Recursively traverses the tree (left = `0`, right = `1`) to generate unique, prefix-free binary paths for each character.
5. **Serialization Header**: Writes character dictionaries at the top of the file as metadata headers (terminated by a separator line `...............................` and the bit count), so any decoder can reconstruct the tree.
6. **Bit Packing**: Translates characters into binary codes and packs them 8-bits at a time into raw bytes, padding the final byte with trailing zeros if necessary.

---

## How to Run

### 1. Web Application (Client-Side)
The web application is live and deployed at:
* **[https://byte-shrink.vercel.app](https://byte-shrink.vercel.app)**

Simply open the link in any browser.
* **Compression Workflow**: Upload any `.txt` file -> Click **Compress** -> Download your compressed file named `<name>_compressed.txt`.
* **Decompression Workflow**: Upload a compressed text file -> Click **Decompress** -> Download your restored file named `<name>_decompressed.txt`.

### 2. Node.js CLI Utility (`huffman.js`)
Requires Node.js installed on your system. Run from the terminal:
* **Compression**:
  ```bash
  node huffman.js compress input.txt output_compressed.txt
  ```
* **Decompression**:
  ```bash
  node huffman.js decompress output_compressed.txt output_decompressed.txt
  ```
* **Default Run** (performs a test roundtrip using files `input.txt`, `output.txt`, and `decoded.txt`):
  ```bash
  node huffman.js
  ```
