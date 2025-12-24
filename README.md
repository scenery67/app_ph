# 자기 전화 앱 (Self Call App)

방범용 AI 통화 서비스 앱입니다. 위험한 상황에서 자신에게 전화를 걸어 AI와 대화하며 도움을 요청할 수 있습니다.

## 주요 기능

### 1. 자기 자신에게 전화 걸기
- 설정한 전화번호로 자동 전화
- Android 및 iOS 지원 (현재 Android 우선 개발)

### 2. 트리거 설정
- **앱 실행 시**: 앱이 실행되면 자동으로 전화
- **뒷면 더블탭**: 휴대폰 뒷면을 더블탭하면 전화 (구현 필요)
- **수동 실행**: 버튼을 눌러 수동으로 전화

### 3. AI 통화
- OpenAI GPT-4o-mini 또는 로컬 모델 사용
- 음성 인식 및 TTS (Text-to-Speech)
- 실시간 대화 가능
- 긴급 상황 자동 감지

### 4. 커스터마이징 가능한 AI 스크립트
- 방범용 기본 스크립트 제공
- 사용자가 직접 스크립트 편집 가능
- 나중에 우울증 상담, 연애 상담 등으로 확장 가능

## 설치 및 실행

### 필수 요구사항
- Node.js 18 이상
- Expo CLI
- Android Studio (Android 개발용)
- Xcode (iOS 개발용, macOS만)

### 설치

```bash
# 의존성 설치
npm install

# 개발 서버 시작
npm start

# Android 에뮬레이터에서 실행
npm run android

# iOS 시뮬레이터에서 실행 (macOS만)
npm run ios
```

## 프로젝트 구조

```
native/
├── app/                    # 앱 화면
│   ├── (tabs)/            # 탭 네비게이션
│   │   ├── index.tsx     # 메인 화면
│   │   └── settings.tsx   # 설정 화면
│   ├── call.tsx          # 통화 화면
│   └── _layout.tsx       # 루트 레이아웃
├── services/              # 비즈니스 로직
│   ├── phoneService.ts   # 전화 걸기
│   ├── aiService.ts      # AI 통화 처리
│   ├── storageService.ts # 설정 저장
│   └── touchService.ts   # 터치 감지
├── types/                 # TypeScript 타입 정의
├── constants/             # 상수 및 설정
└── components/            # 재사용 가능한 컴포넌트
```

## 설정 방법

1. **앱 실행 후 설정 화면으로 이동**
2. **전화번호 입력**: 자신의 전화번호를 입력
3. **트리거 선택**: 원하는 트리거 방식 선택
4. **AI 모델 선택**: OpenAI 또는 로컬 모델 선택
5. **AI 스크립트 편집** (선택사항): 기본 방범용 스크립트를 수정하거나 커스터마이징
6. **앱 활성화**: 토글을 켜서 앱 활성화
7. **설정 저장**: 저장 버튼 클릭

## OpenAI API 사용 (선택사항)

OpenAI API를 사용하려면:
1. [OpenAI](https://platform.openai.com/)에서 API 키 발급
2. 설정 화면에서 API 키 입력
3. AI 모델을 "OpenAI"로 선택

API 키가 없어도 기본 응답으로 동작합니다.

## Android 권한

앱이 다음 권한을 요청합니다:
- `CALL_PHONE`: 전화 걸기
- `READ_PHONE_STATE`: 전화 상태 확인
- `RECORD_AUDIO`: 음성 녹음
- `MODIFY_AUDIO_SETTINGS`: 오디오 설정 변경
- `INTERNET`: AI API 통신
- `ACCESS_NETWORK_STATE`: 네트워크 상태 확인

## 향후 개발 계획

- [ ] 뒷면 더블탭 감지 기능 완전 구현 (네이티브 모듈 필요)
- [ ] 음성 인식 기능 완전 구현 (Web Speech API 또는 expo-speech-recognition)
- [ ] 통화 기록 저장 및 조회
- [ ] 다양한 AI 스크립트 템플릿 제공
- [ ] iOS 완전 지원
- [ ] 백그라운드 실행 지원
- [ ] 긴급 연락처 자동 전화 기능

## 주의사항

- 이 앱은 방범용 도구로 개발되었습니다
- 실제 긴급 상황에서는 112(경찰) 또는 119(소방)에 먼저 연락하세요
- 뒷면 더블탭 기능은 일부 기기에서만 작동할 수 있습니다
- 음성 인식 기능은 네트워크 연결이 필요할 수 있습니다

## 라이선스

이 프로젝트는 개인 사용 목적으로 개발되었습니다.
