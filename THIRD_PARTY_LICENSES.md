# Third-party notices

## Reference watermark assets and geometry: GargantuaX/gemini-watermark-remover (MIT)
`public/assets/bg_48.png` and `public/assets/bg_96.png` are copied from https://github.com/GargantuaX/gemini-watermark-remover (src/assets). Veo geometry observations (72px sparkle / 108px margin at 1080p, 48px / 72px at 720p) come from its video catalog. Its license, verbatim:

MIT License

Copyright (c) 2025 Jad
Copyright (c) 2024 AllenK (Kwyshell)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## dearabhin/gemini-watermark-remover: NOT used
The brief named https://github.com/dearabhin/gemini-watermark-remover as the primary reference. Its README badge and package.json say "MIT", but the repository contains **no LICENSE file**, so redistribution rights are unclear. Per the brief's own instruction, no source code or assets were copied from it. The removal math (reverse alpha blending) is a standard formula and was implemented independently in TypeScript; detection, gain estimation and the pipeline are original to this project.

## Runtime dependencies
| Package | Version | License |
|---|---|---|
| mediabunny | 1.66.7 | MPL-2.0 (unmodified; source: https://github.com/Vanilagy/mediabunny) |
| next, react, react-dom | 16.5.1 / 19.3.1 | MIT |
| tailwindcss, @tailwindcss/postcss | 4.3.5 | MIT |
| lucide-react | 1.91.0 | ISC |
| @fontsource-variable/manrope | 5.2.8 | OFL-1.1 (Manrope font) |

Dev only: typescript (Apache-2.0), tsx, pngjs (MIT).
"Gemini" and "Veo" are trademarks of Google. Clearframe is not affiliated with or endorsed by Google.
