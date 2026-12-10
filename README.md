# 파티 점수판

참가자별 점수를 올리고 내리는 정적 스코어보드. 빌드 도구 없이 HTML/CSS/JS 파일만으로 동작하고,
데이터는 브라우저 localStorage에 저장된다.

## 로컬 실행

```bash
cd party_scoreboard
python3 -m http.server 8000
# http://localhost:8000 접속
```

`index.html`을 더블클릭해 `file://`로 열어도 동작하지만, 브라우저에 따라 localStorage 저장이
막힐 수 있어 위 방식을 권장한다.

## GitHub Pages 배포

```bash
git init
git add .
git commit -m "add party scoreboard"
git branch -M main
git remote add origin https://github.com/<계정>/<저장소>.git
git push -u origin main
```

저장소 **Settings → Pages → Build and deployment**에서 Source를 `Deploy from a branch`,
브랜치를 `main` / `(root)`로 지정하면 `https://<계정>.github.io/<저장소>/` 로 공개된다.

## 파일

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 구조 |
| `style.css` | 다크 테마 스타일 |
| `app.js` | 참가자 관리, 점수 계산, localStorage 저장 |

## 메모

- 점수는 **기기·브라우저별로 따로** 저장된다. 여러 기기에서 같은 점수판을 공유하려면 별도 서버가 필요하다.
- 동점이면 먼저 추가한 참가자가 위로 간다.
