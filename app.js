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

// UI State & Elements
let selectedFile = null;
let currentBlob = null;
let currentBlobName = "";

const fileInput = document.getElementById('file-input');
const fileNameText = document.getElementById('file-name-text');
const uploadBtn = document.getElementById('upload-btn');

const stepOperation = document.getElementById('step-operation');
const compressBtn = document.getElementById('compress-btn');
const decompressBtn = document.getElementById('decompress-btn');
const gearIcon = document.getElementById('gear-icon');

const stepOutput = document.getElementById('step-output');
const outputStatus = document.getElementById('output-status');
const loadingContainer = document.getElementById('loading-container');
const downloadContainer = document.getElementById('download-container');
const downloadBtnAction = document.getElementById('download-btn-action');
const statsBox = document.getElementById('stats-box');

const startOverBtn = document.getElementById('start-over-btn');
const readMoreBtn = document.getElementById('read-more-btn');
const infoModal = document.getElementById('info-modal');
const closeModalBtn = document.getElementById('close-modal-btn');

// File Upload Handler
fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        selectedFile = e.target.files[0];
        fileNameText.textContent = selectedFile.name;
    }
});

uploadBtn.addEventListener('click', () => {
    if (!selectedFile) {
        alert("Please select a file first.");
        return;
    }

    // Show Step 2
    stepOperation.classList.remove('hidden');
    compressBtn.removeAttribute('disabled');
    decompressBtn.removeAttribute('disabled');

    // Smooth scroll to Step 2
    stepOperation.scrollIntoView({ behavior: 'smooth' });
});

// Compress Action
compressBtn.addEventListener('click', () => {
    if (!selectedFile) return;

    // Set UI to loading state
    setLoadingState(true, "Compressing your file...");
    gearIcon.classList.add('spinning');

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const arrayBuffer = e.target.result;
            const inputBuf = new Uint8Array(arrayBuffer);

            if (inputBuf.length === 0) {
                throw new Error("File is empty.");
            }

            // Perform Compression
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

            // Build metadata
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

            const headerBuf = new TextEncoder().encode(metadata);
            const binaryBuf = new Uint8Array(outBytes);
            const finalBuf = new Uint8Array(headerBuf.length + binaryBuf.length);
            finalBuf.set(headerBuf);
            finalBuf.set(binaryBuf, headerBuf.length);

            currentBlob = new Blob([finalBuf], { type: 'application/octet-stream' });

            // Format name: e.g. input.txt -> input_compressed.txt
            let outName = selectedFile.name;
            if (outName.endsWith('.txt')) {
                outName = outName.slice(0, -4) + '_compressed.txt';
            } else {
                outName += '_compressed.txt';
            }
            currentBlobName = outName;

            // Stats calculation
            const origSize = inputBuf.length;
            const compSize = finalBuf.length;
            const savings = ((1 - (compSize / origSize)) * 100).toFixed(1);

            // Finish loader with delay
            setTimeout(() => {
                setLoadingState(false);
                gearIcon.classList.remove('spinning');
                displayStats([
                    { label: "Original Size", val: `${origSize} bytes` },
                    { label: "Compressed Size", val: `${compSize} bytes` },
                    { label: "Space Saved", val: `${savings}%` }
                ]);
            }, 1000);

        } catch (error) {
            alert(`Compression failed: ${error.message}`);
            resetLoadingUI();
        }
    };
    reader.readAsArrayBuffer(selectedFile);
});

// Decompress Action
decompressBtn.addEventListener('click', () => {
    if (!selectedFile) return;

    // Set UI to loading state
    setLoadingState(true, "Decompressing your file...");
    gearIcon.classList.add('spinning');

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const arrayBuffer = e.target.result;
            const buf = new Uint8Array(arrayBuffer);
            let offset = 0;

            if (buf.length === 0) {
                throw new Error("File is empty.");
            }

            function readLine() {
                const lineBytes = [];
                while (offset < buf.length) {
                    const b = buf[offset++];
                    if (b === 10) break; // '\n'
                    lineBytes.push(b);
                }
                return new TextDecoder().decode(new Uint8Array(lineBytes));
            }

            const decodeMap = new Map();
            while (true) {
                const line = readLine();
                if (line === "...............................") {
                    break;
                }
                if (!line) {
                    throw new Error("Invalid file format. Separator missing.");
                }
                const parts = line.split(" ");
                if (parts.length < 2) {
                    throw new Error(`Invalid metadata format: ${line}`);
                }
                const ascii = parseInt(parts[0], 10);
                const code = parts[1];
                decodeMap.set(code, ascii);
            }

            const totalBitsLine = readLine();
            if (!totalBitsLine) {
                throw new Error("Invalid file format. Missing total bits field.");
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

            currentBlob = new Blob([new Uint8Array(decodedBytes)], { type: 'text/plain' });

            // Format name: e.g. input_compressed.txt -> input_decompressed.txt
            let outName = selectedFile.name;
            if (outName.endsWith('_compressed.txt')) {
                outName = outName.slice(0, -15) + '_decompressed.txt';
            } else if (outName.endsWith('.txt')) {
                outName = outName.slice(0, -4) + '_decompressed.txt';
            } else {
                outName += '_decompressed.txt';
            }
            currentBlobName = outName;

            // Finish loader with delay
            setTimeout(() => {
                setLoadingState(false);
                gearIcon.classList.remove('spinning');
                displayStats([
                    { label: "Compressed Size", val: `${buf.length} bytes` },
                    { label: "Decompressed Size", val: `${decodedBytes.length} bytes` },
                    { label: "Dictionary Keys", val: `${decodeMap.size}` }
                ]);
            }, 1000);

        } catch (error) {
            alert(`Decompression failed: ${error.message}`);
            resetLoadingUI();
        }
    };
    reader.readAsArrayBuffer(selectedFile);
});

// Download Action
downloadBtnAction.addEventListener('click', () => {
    if (!currentBlob || !currentBlobName) return;
    const url = URL.createObjectURL(currentBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentBlobName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
});

// Loading state UI helpers
function setLoadingState(isLoading, statusText = "") {
    stepOutput.classList.remove('hidden');
    if (isLoading) {
        outputStatus.textContent = statusText;
        loadingContainer.classList.remove('hidden');
        downloadContainer.classList.add('hidden');
        stepOutput.scrollIntoView({ behavior: 'smooth' });
    } else {
        outputStatus.textContent = "Your file is ready!";
        loadingContainer.classList.add('hidden');
        downloadContainer.classList.remove('hidden');
    }
}

function resetLoadingUI() {
    stepOutput.classList.add('hidden');
    loadingContainer.classList.add('hidden');
    downloadContainer.classList.add('hidden');
    gearIcon.classList.remove('spinning');
}

function displayStats(stats) {
    statsBox.innerHTML = "";
    stats.forEach(item => {
        const row = document.createElement('div');
        row.className = 'stats-row';
        row.innerHTML = `
            <span class="stats-label">${item.label}</span>
            <span class="stats-val">${item.val}</span>
        `;
        statsBox.appendChild(row);
    });
}

// Start Over
startOverBtn.addEventListener('click', () => {
    selectedFile = null;
    currentBlob = null;
    currentBlobName = "";

    fileInput.value = "";
    fileNameText.textContent = "No file chosen";

    stepOperation.classList.add('hidden');
    compressBtn.setAttribute('disabled', 'true');
    decompressBtn.setAttribute('disabled', 'true');

    resetLoadingUI();

    document.body.scrollIntoView({ behavior: 'smooth' });
});

// Modal Logic
readMoreBtn.addEventListener('click', () => {
    infoModal.classList.remove('hidden');
});

closeModalBtn.addEventListener('click', () => {
    infoModal.classList.add('hidden');
});

infoModal.addEventListener('click', (e) => {
    if (e.target === infoModal) {
        infoModal.classList.add('hidden');
    }
});
