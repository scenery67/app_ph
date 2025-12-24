// 앱 타입 정의

export type TriggerType = 'app_launch' | 'double_tap_back' | 'manual';

export interface AIScript {
  id: string;
  name: string;
  content: string;
  isDefault?: boolean; // 기본 제공 스크립트인지 여부
}

export interface AppSettings {
  triggerType: TriggerType;
  phoneNumber: string;
  aiScript: string; // 현재 선택된 스크립트 내용 (하위 호환성 유지)
  selectedScriptId?: string; // 현재 선택된 스크립트 ID
  aiScripts?: AIScript[]; // 사용자 정의 스크립트 목록
  aiModel: 'openai' | 'local';
  openaiApiKey?: string;
  isEnabled: boolean;
  callDurationMinutes?: number; // 통화 지속 시간 (분), 0이면 무제한
  autoEndCall?: boolean; // 자동 종료 활성화 여부
}

export interface CallState {
  isCalling: boolean;
  isInCall: boolean;
  isRecording: boolean;
}

export interface AIConversation {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

