# 팀 협업 및 수정 제안 가이드

이 프로젝트(`snowlime/seoul-night-cliff-dashboard`)는 **팀원 누구나 수정안을 제안하되, 최종 관리자(`@snowlime`)의 확인과 승인을 거쳐야 실제 웹사이트(GitHub Pages)에 반영**되도록 운영됩니다.

---

## 전체 작업 흐름

```text
[1] 새 브랜치 생성 → [2] 파일 수정 & 커밋 → [3] Pull Request(PR) 생성
  → [4] 자동 빌드 검사 통과 → [5] @snowlime 검토 및 승인(Approve & Merge)
  → [6] 1분 뒤 GitHub Pages 웹사이트 자동 업데이트!
```

> **`main` 브랜치에 직접 Push할 수 없습니다.** 반드시 새로운 작업 브랜치를 만들어 Pull Request(PR)로 올려주세요.

---

## GitHub Desktop으로 작업하는 방법 (가장 쉬움)

### 1단계: 프로젝트 가져오기 (최초 1회)
1. 팀장(`@snowlime`)에게 보낸 저장소 초대 메일(또는 GitHub 알림)에서 **`Accept invitation`** 클릭
2. **GitHub Desktop** 실행 → `File` → **`Clone repository...`** → `snowlime/seoul-night-cliff-dashboard` 선택 후 **`Clone`**
3. 터미널에서 최초 1회 패키지 설치:
   ```bash
   npm install
   npm run dev
   ```

### 2단계: 내 작업용 브랜치 만들기 (매 작업마다)
1. GitHub Desktop 상단 **`Fetch origin`**을 눌러 최신 버전으로 맞춥니다.
2. 상단 **`Current Branch`** (`main`) 클릭 → **`New Branch`** 클릭
3. 브랜치 이름을 알아보기 쉽게 짓고 생성합니다.
   - 예: `feat/data-update`, `fix/map-label`, `style/table-color`

### 3단계: 수정 후 커밋 & Pull Request 올리기
1. 코드나 데이터(`public/data/dongs_analysis.json` 등)를 수정하고 로컬(`npm run dev`)에서 화면을 확인합니다.
2. GitHub Desktop 왼쪽 아래 **Summary**에 수정 내용을 적고 **`Commit to <내 브랜치명>`** 클릭
3. 상단 **`Publish branch`** (또는 **`Push origin`**) 클릭
4. 바로 뜨는 **`Create Pull Request`** 버튼을 클릭하면 GitHub 웹사이트가 열립니다.
5. 자동으로 채워지는 PR 양식에 수정 내용을 간단히 적고 초록색 **`Create pull request`** 버튼 클릭!

### 4단계: 자동 검사 및 최종 승인 대기
- PR을 올리면 GitHub이 자동으로 **`Typecheck & Vite Build`** 검사를 실행합니다. (초록색 체크 ✓가 뜨면 빌드 정상)
- 자동으로 **`@snowlime`**에게 검토 요청이 전달되며, 승인 후 **Merge**되면 약 1분 뒤 실제 대시보드 사이트에 자동 반영됩니다.

---

## (참고) Collaborator 초대 없이 참여할 때 (Fork 방식)
저장소에 Collaborator로 초대받지 않은 경우에도 참여할 수 있습니다.
1. `https://github.com/snowlime/seoul-night-cliff-dashboard` 우측 상단 **`Fork`** 클릭
2. 본인 계정으로 복사된 저장소에서 수정 후 **`Contribute` → `Open pull request`** 클릭
3. `@snowlime`이 검토·승인하면 본 저장소와 GitHub Pages에 반영됩니다.
