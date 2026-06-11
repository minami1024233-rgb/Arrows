import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import fetch from 'node-fetch';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;
const upload = multer({ dest: path.join(__dirname, 'uploads'), limits: { fileSize: 20 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const referenceImages = [
  { label: 'Image B - base line-grammar reference', file: 'base-line-grammar.png' },
  { label: 'Image C - block-filling reference', file: 'block-filling.png' },
  { label: 'Image D - portrait handling reference', file: 'portrait-handling.png' },
  { label: 'Image E - complex-detail simplification reference', file: 'detail-simplification.png' }
];

const ARROWS_PROMPT = `Transform Image A into an Arrows Puzzle Escape style illustration.

Image A is the source photo uploaded by the user.
Image B is the base line-grammar reference.
Image C is the block-filling reference.
Image D is the portrait handling reference.
Image E is the complex-detail simplification reference.

Follow the references closely. The output must have a white background and dark navy or near-black medium-weight lines. This must NOT look like ordinary line art or a generic contour drawing. The subject should be simplified into larger shape blocks, then filled with clean maze-like arrow paths.

Strict rules:
1. Each line segment must have an arrow on only one end.
2. Never place arrows on both ends of the same line.
3. Never allow lines to overlap, cross, merge incorrectly, or tangle together.
4. Lines must be smooth, continuous, orderly, and clearly spaced.
5. Avoid obvious closed outer contours.
6. Preserve subject recognition, but prioritize the Arrows Puzzle Escape style over literal detail copying.

Region rules:
- Bare skin (face, neck, hands, arms, exposed skin): very few lines or mostly left open.
- Hair: flowing but organized arrow paths, richer than skin but never overlapping.
- Clothing: simplified into larger blocks and filled with arrow paths.
- Accessories, flowers, lace, veil, jewelry, embroidery, and complex patterns: simplify into larger masses or secondary blocks, then fill with arrow paths instead of reproducing every tiny detail literally.

Do not generate:
- ordinary black-and-white line art
- standard contour sketches
- double-arrow line segments
- overlapping lines
- rough, shaky, fuzzy, or broken lines
- overly literal tiny detail reconstruction

The final result should feel clean, elegant, structured, maze-like, and visually consistent with the references.`;

function cleanup(filePath) {
  if (filePath && fs.existsSync(filePath)) fs.unlink(filePath, () => {});
}

app.get('/api/config', (_, res) => {
  res.json({
    references: referenceImages.map(r => ({ label: r.label, url: `/refs/${r.file}` })),
    prompt: ARROWS_PROMPT,
    accessRequired: Boolean(process.env.ACCESS_CODE)
  });
});

app.post('/api/generate', upload.single('image'), async (req, res) => {
  if (!process.env.OPENAI_API_KEY) {
    cleanup(req.file?.path);
    return res.status(500).json({ error: 'Missing OPENAI_API_KEY. Copy .env.example to .env and add your key.' });
  }
  if (!req.file) return res.status(400).json({ error: 'Please upload an image.' });

  if (process.env.ACCESS_CODE && req.body.accessCode !== process.env.ACCESS_CODE) {
    cleanup(req.file?.path);
    return res.status(401).json({ error: '访问码不正确。' });
  }

  const quality = req.body.quality || 'medium';
  const size = req.body.size || '1024x1536';
  const extraInstruction = (req.body.extraInstruction || '').trim();
  const prompt = extraInstruction ? `${ARROWS_PROMPT}\n\nAdditional user refinement for this run:\n${extraInstruction}` : ARROWS_PROMPT;

  const form = new FormData();
  form.append('model', 'gpt-image-2');
  form.append('prompt', prompt);
  form.append('size', size);
  form.append('quality', quality);
  form.append('output_format', 'png');

  // Image A first, then fixed references B-E.
  form.append('image[]', fs.createReadStream(req.file.path), { filename: req.file.originalname || 'source.png' });
  for (const ref of referenceImages) {
    const refPath = path.join(__dirname, 'public', 'refs', ref.file);
    form.append('image[]', fs.createReadStream(refPath), { filename: ref.file });
  }

  try {
    const apiRes = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        ...form.getHeaders()
      },
      body: form
    });

    const text = await apiRes.text();
    if (!apiRes.ok) {
      let message = text;
      try { message = JSON.parse(text).error?.message || text; } catch {}
      return res.status(apiRes.status).json({ error: message });
    }

    const data = JSON.parse(text);
    const b64 = data.data?.[0]?.b64_json;
    if (!b64) return res.status(502).json({ error: 'The API response did not include image data.' });
    res.json({ image: `data:image/png;base64,${b64}` });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Generation failed.' });
  } finally {
    cleanup(req.file.path);
  }
});

app.listen(port, () => {
  console.log(`Arrows generator running at http://localhost:${port}`);
});
