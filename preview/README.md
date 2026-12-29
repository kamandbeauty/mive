# Preview frames — `index.html` (Mive street scene)

Rendered headless at 1080×1920 (30 fps timeline, 480 frames = 16 s).

| file | time | what it shows |
|---|---|---|
| `f000.png` | 0.0 s | start: bike stopped, rider's foot down, pigeons on the road |
| `f075.png` | 2.5 s | pulling away, snow ruts, parked Paykans |
| `f150.png` | 5.0 s | mid-street, mosque wall on the right |
| `f300.png` | 10.0 s | minaret + mosque gateway ahead, deepest shadows |
| `f375.png` | 12.5 s | passing the mosque, tower close on the right |
| `f450.png` | 15.0 s | final stretch, arch gate at the end of the street |
| `contact.png` | — | all six frames as one sheet |

Regenerate:

```bash
cd /home/user/render
node shot.mjs --frames=0,75,150,300,375,450 --w=1080 --h=1920 --q=preview --out=/home/user/mive/preview
```
