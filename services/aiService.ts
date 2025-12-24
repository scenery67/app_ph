// AI 통화 서비스
import { AIConversation } from '@/types';

interface AIResponse {
  text: string;
  isEmergency: boolean;
}

export const aiService = {
  // OpenAI API를 사용한 AI 응답 생성
  async generateResponse(
    userMessage: string,
    conversationHistory: AIConversation[],
    systemScript: string,
    apiKey?: string
  ): Promise<AIResponse> {
    try {
      if (!apiKey) {
        // API 키가 없으면 기본 응답 반환
        return this.getDefaultResponse(userMessage);
      }

      const messages = [
        { role: 'system', content: systemScript },
        ...conversationHistory.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
        { role: 'user', content: userMessage },
      ];

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini', // 비용 효율적인 모델
          messages: messages,
          temperature: 0.7,
          max_tokens: 150,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API 오류: ${response.statusText}`);
      }

      const data = await response.json();
      const aiText = data.choices[0]?.message?.content || '죄송합니다. 다시 말씀해주세요.';

      // 긴급 상황 키워드 감지
      const emergencyKeywords = ['위험', '도와', '구조', '경찰', '119', '긴급'];
      const isEmergency = emergencyKeywords.some(
        (keyword) => userMessage.includes(keyword) || aiText.includes(keyword)
      );

      return {
        text: aiText,
        isEmergency,
      };
    } catch (error) {
      console.error('AI 응답 생성 오류:', error);
      return this.getDefaultResponse(userMessage);
    }
  },

  // 기본 응답 (API 키가 없거나 오류 발생 시)
  getDefaultResponse(userMessage: string): AIResponse {
    const lowerMessage = userMessage.toLowerCase();

    // 긴급 상황 감지
    if (lowerMessage.includes('위험') || lowerMessage.includes('도와') || lowerMessage.includes('구조')) {
      return {
        text: '긴급 상황으로 인식했습니다. 침착하게 현재 위치와 상황을 알려주세요. 필요하시면 112나 119에 연락하시기 바랍니다.',
        isEmergency: true,
      };
    }

    // 일반 응답
    const responses = [
      '네, 말씀해주세요.',
      '안전하신가요?',
      '상황을 설명해주세요.',
      '도움이 필요하신가요?',
      '알겠습니다. 계속 말씀해주세요.',
    ];

    return {
      text: responses[Math.floor(Math.random() * responses.length)],
      isEmergency: false,
    };
  },

  // 음성을 텍스트로 변환 (Web Speech API 사용)
  async speechToText(audioBlob?: Blob): Promise<string> {
    // 실제 구현에서는 expo-speech-recognition 또는 다른 라이브러리 사용
    // 여기서는 기본 구현만 제공
    return new Promise((resolve) => {
      // 실제 구현 필요
      resolve('');
    });
  },
};

