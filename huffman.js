import fs from 'fs';

class Node {
    constructor(count = 0, val = '?') {
        this.left = null;
        this.right = null;
        this.val = val;
        this.count = count;
    }
}

class MinHeap {
    constructor(compareFn) {
        this.heap = [];
        this.compare = compareFn || ((a, b) => a - b);
    }

    size() {
        return this.heap.length;
    }

    empty() {
        return this.heap.length === 0;
    }

    push(val) {
        this.heap.push(val);
        this._up(this.heap.length - 1);
    }

    pop() {
        if (this.empty()) return null;
        const top = this.heap[0];
        const bottom = this.heap.pop();
        if (this.heap.length > 0) {
            this.heap[0] = bottom;
            this._down(0);
        }
        return top;
    }

    top() {
        return this.empty() ? null : this.heap[0];
    }

    _up(i) {
        while (i > 0) {
            const p = Math.floor((i - 1) / 2);
            if (this.compare(this.heap[i], this.heap[p]) < 0) {
                this._swap(i, p);
                i = p;
            } else {
                break;
            }
        }
    }

    _down(i) {
        const len = this.heap.length;
        while (2 * i + 1 < len) {
            let left = 2 * i + 1;
            let right = 2 * i + 2;
            let best = i;
            if (this.compare(this.heap[left], this.heap[best]) < 0) {
                best = left;
            }
            if (right < len && this.compare(this.heap[right], this.heap[best]) < 0) {
                best = right;
            }
            if (best !== i) {
                this._swap(i, best);
                i = best;
            } else {
                break;
            }
        }
    }

    _swap(i, j) {
        const temp = this.heap[i];
        this.heap[i] = this.heap[j];
        this.heap[j] = temp;
    }
}

class Huffman {
    constructor() {
        this.mp = new Map();
        this.root = null;
        this.pq = new MinHeap((a, b) => a.count - b.count);
    }

    push(val, count) {
        const newNode = new Node(count, val);
        this.pq.push(newNode);
    }

    fill_map(root, code) {
        if (root === null) {
            return;
        }
        if (root.left === null && root.right === null) {
            this.mp.set(root.val, code);
        }
        if (root.left) {
            this.fill_map(root.left, code + '0');
        }
        if (root.right) {
            this.fill_map(root.right, code + '1');
        }
    }

    fill() {
        if (this.pq.empty()) {
            return;
        }
        if (this.pq.size() === 1) {
            this.root = this.pq.top();
            this.mp.set(this.root.val, "0");
            return;
        }
        while (this.pq.size() !== 1) {
            const first = this.pq.pop();
            const second = this.pq.pop();
            const newVal = first.count + second.count;
            const newNode = new Node(newVal, '?');
            newNode.left = first;
            newNode.right = second;
            this.pq.push(newNode);
        }

        this.root = this.pq.top();
        this.fill_map(this.root, "");
    }
}

function encodeFile(inputPath, outputPath) {
    if (!fs.existsSync(inputPath)) {
        throw new Error(`Failed to open input file: ${inputPath}`);
    }
    const inputBuf = fs.readFileSync(inputPath);
    const freq = new Map();
    for (let i = 0; i < inputBuf.length; i++) {
        const byteVal = inputBuf[i];
        freq.set(byteVal, (freq.get(byteVal) || 0) + 1);
    }

    const hm = new Huffman();
    for (const [charVal, count] of freq) {
        hm.push(charVal, count);
    }
    hm.fill();

    // Build metadata string
    let metadata = "";
    for (const [charVal, count] of freq) {
        metadata += `${charVal} ${hm.mp.get(charVal)}\n`;
    }
    metadata += "...............................\n";

    // Build bit string
    let bitString = "";
    for (let i = 0; i < inputBuf.length; i++) {
        const byteVal = inputBuf[i];
        bitString += hm.mp.get(byteVal);
    }

    // Write total number of bits
    metadata += `${bitString.length}\n`;

    // Pack bits into bytes
    const outBytes = [];
    let byte = 0;
    let bitCount = 0;
    for (let i = 0; i < bitString.length; i++) {
        const bit = bitString[i];
        byte = (byte << 1) | (bit === '1' ? 1 : 0);
        bitCount++;
        if (bitCount === 8) {
            outBytes.push(byte);
            byte = 0;
            bitCount = 0;
        }
    }
    if (bitCount > 0) {
        byte = byte << (8 - bitCount);
        outBytes.push(byte);
    }

    const headerBuf = Buffer.from(metadata, 'utf-8');
    const binaryBuf = Buffer.from(outBytes);
    const finalBuf = Buffer.concat([headerBuf, binaryBuf]);
    fs.writeFileSync(outputPath, finalBuf);
}

function decodeFile(outputPath, decodedPath) {
    if (!fs.existsSync(outputPath)) {
        throw new Error(`Cannot open input file: ${outputPath}`);
    }
    const buf = fs.readFileSync(outputPath);
    let offset = 0;

    function readLine() {
        const lineBytes = [];
        while (offset < buf.length) {
            const b = buf[offset++];
            if (b === 10) { // '\n'
                break;
            }
            lineBytes.push(b);
        }
        return Buffer.from(lineBytes).toString('utf-8');
    }

    const decodeMap = new Map();
    while (true) {
        const line = readLine();
        if (line === "...............................") {
            break;
        }
        if (!line) {
            throw new Error("Invalid metadata format, reached EOF before separator");
        }
        const parts = line.split(" ");
        if (parts.length < 2) {
            throw new Error(`Invalid metadata line: ${line}`);
        }
        const ascii = parseInt(parts[0], 10);
        const code = parts[1];
        decodeMap.set(code, ascii);
    }

    const totalBitsLine = readLine();
    if (!totalBitsLine) {
        throw new Error("Invalid format: expected total bits count");
    }
    const totalBits = parseInt(totalBitsLine, 10);

    let curr = "";
    const decodedBytes = [];
    let bitCounter = 0;
    while (offset < buf.length && bitCounter < totalBits) {
        const byteVal = buf[offset++];
        for (let i = 7; i >= 0 && bitCounter < totalBits; i--) {
            curr += ((byteVal >> i) & 1) ? '1' : '0';
            bitCounter++;
            if (decodeMap.has(curr)) {
                decodedBytes.push(decodeMap.get(curr));
                curr = "";
            }
        }
    }

    if (curr.length > 0) {
        console.warn("Warning: corrupted encoded data");
    }

    fs.writeFileSync(decodedPath, Buffer.from(decodedBytes));
}

// CLI routing
const args = process.argv.slice(2);
if (args.length === 0) {
    console.log("No arguments specified. Running default workflow (encode 'input.txt' -> 'output.txt', then decode 'output.txt' -> 'decoded.txt')...");
    try {
        console.log("Encoding input.txt -> output.txt...");
        encodeFile('input.txt', 'output.txt');
        console.log("Decoding output.txt -> decoded.txt...");
        decodeFile('output.txt', 'decoded.txt');
        console.log("Done!");
    } catch (err) {
        console.error("Error during execution:", err.message);
    }
} else {
    const command = args[0];
    if (command === 'encode') {
        const input = args[1] || 'input.txt';
        const output = args[2] || 'output.txt';
        console.log(`Encoding ${input} -> ${output}...`);
        try {
            encodeFile(input, output);
            console.log("Encoding complete.");
        } catch (err) {
            console.error("Error:", err.message);
        }
    } else if (command === 'decode') {
        const output = args[1] || 'output.txt';
        const decoded = args[2] || 'decoded.txt';
        console.log(`Decoding ${output} -> ${decoded}...`);
        try {
            decodeFile(output, decoded);
            console.log("Decoding complete.");
        } catch (err) {
            console.error("Error:", err.message);
        }
    } else {
        console.log("Usage:");
        console.log("  node huffman.js");
        console.log("  node huffman.js encode [input_file] [output_file]");
        console.log("  node huffman.js decode [output_file] [decoded_file]");
    }
}
