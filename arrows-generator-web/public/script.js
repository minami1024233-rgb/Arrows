const input = document.getElementById('imageInput');
const dropzone = document.getElementById('dropzone');
const previewBox = document.getElementById('previewBox');
const resultBox = document.getElementById('resultBox');
const generateBtn = document.getElementById('generateBtn');
const downloadLink = document.getElementById('downloadLink');
const fileName = document.getElementById('fileName');
const sizeSelect = document.getElementById('sizeSelect');
const qualitySelect = document.getElementById('qualitySelect');
const extraInstruction = document.getElementById('extraInstruction');
const refs = document.getElementById('refs');
const promptDialog = document.getElementById('promptDialog');
const promptText = document.getElementById('promptText');
const showPromptBtn = document.getElementById('showPromptBtn');
const accessCodeWrap = document.getElementById('accessCodeWrap');
const accessCode = document.getElementById('accessCode');

let selectedFile = null;

async function loadConfig() {
  const res = await fetch('/api/config');
  const config = await res.json();
  promptText.textContent = config.prompt;
  if (config.accessRequired) accessCodeWrap.classList.remove('hidden');
  refs.innerHTML = config.references.map(ref => `
    <div class="ref">
      <img src="${ref.url}" alt="${ref.label}" />
      <p>${ref.label}</p>
    </div>
  `).join('');
}

function setPreview(file) {
  selectedFile = file;
  fileName.textContent = file.name;
  const url = URL.createObjectURL(file);
  previewBox.classList.remove('empty');
  previewBox.innerHTML = `<img src="${url}" alt="uploaded preview" />`;
  resultBox.classList.add('empty');
  resultBox.innerHTML = '生成后在这里显示';
  downloadLink.classList.add('hidden');
  generateBtn.disabled = false;
}

input.addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  if (file) setPreview(file);
});

['dragenter', 'dragover'].forEach(type => {
  dropzone.addEventListener(type, event => {
    event.preventDefault();
    dropzone.classList.add('dragover');
  });
});
['dragleave', 'drop'].forEach(type => {
  dropzone.addEventListener(type, event => {
    event.preventDefault();
    dropzone.classList.remove('dragover');
  });
});
dropzone.addEventListener('drop', event => {
  const file = event.dataTransfer.files?.[0];
  if (file) setPreview(file);
});

showPromptBtn.addEventListener('click', () => promptDialog.showModal());

generateBtn.addEventListener('click', async () => {
  if (!selectedFile) return;
  generateBtn.disabled = true;
  generateBtn.textContent = '生成中…';
  resultBox.classList.remove('empty');
  resultBox.innerHTML = `<div class="loading"><div class="spinner"></div><div>正在生成，复杂图片可能需要 1–2 分钟</div></div>`;
  downloadLink.classList.add('hidden');

  const form = new FormData();
  form.append('image', selectedFile);
  form.append('size', sizeSelect.value);
  form.append('quality', qualitySelect.value);
  form.append('extraInstruction', extraInstruction.value);
  form.append('accessCode', accessCode?.value || '');

  try {
    const res = await fetch('/api/generate', { method: 'POST', body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '生成失败');
    resultBox.innerHTML = `<img src="${data.image}" alt="generated arrows style" />`;
    downloadLink.href = data.image;
    downloadLink.classList.remove('hidden');
  } catch (err) {
    resultBox.innerHTML = `<div class="error">${err.message}</div>`;
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = '生成箭头图';
  }
});

loadConfig();
