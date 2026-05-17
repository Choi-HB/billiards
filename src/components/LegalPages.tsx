import React from 'react';

export const PrivacyPolicy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-8 bg-black/40 rounded-xl border border-white/10 text-[var(--text-secondary)] leading-relaxed">
      <h2 className="text-3xl font-bold text-white mb-8 border-b border-white/20 pb-4">개인정보처리방침</h2>
      <div className="space-y-6">
        <section>
          <h3 className="text-xl font-bold text-white mb-2">1. 개인정보의 처리 목적</h3>
          <p>CueMaster AI (이하 '회사')는 다음의 목적을 위하여 개인정보를 처리합니다. 처리하고 있는 개인정보는 다음의 목적 이외의 용도로는 이용되지 않으며 이용 목적이 변경될 시에는 「개인정보 보호법」 에 따라 별도의 동의를 받는 등 필요한 조치를 이행할 예정입니다.</p>
          <ul className="list-disc pl-6 mt-2">
            <li>서비스 제공: 게임 시뮬레이션 및 사용자 환경 커스터마이징, 점수 기록 및 분석 등</li>
            <li>서비스 개선: AI 모델 학습 및 시스템 오류 수정, 신규 기능 개발</li>
          </ul>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">2. 수집하는 개인정보 항목</h3>
          <p>회사는 서비스 제공을 위해 아래와 같은 최소한의 개인정보 및 비식별 데이터를 수집하고 있습니다.</p>
          <ul className="list-disc pl-6 mt-2">
            <li>필수 항목: 접속 IP 정보, 쿠키, 서비스 이용 기록(게임 플레이 로그 등)</li>
            <li>선택 항목: 없음</li>
          </ul>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">3. 개인정보의 처리 및 보유 기간</h3>
          <p>① 회사는 법령에 따른 개인정보 보유·이용기간 또는 정보주체로부터 개인정보 수집 시에 동의받은 개인정보 보유·이용기간 내에서 개인정보를 처리·보유합니다.</p>
          <p>② 각각의 개인정보 처리 및 보유 기간은 다음과 같습니다.</p>
          <ul className="list-disc pl-6 mt-2">
            <li>웹사이트 방문 기록: 3개월 (통신비밀보호법)</li>
          </ul>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">4. 정보주체의 권리, 의무 및 그 행사방법</h3>
          <p>이용자는 개인정보주체로서 다음과 같은 권리를 행사할 수 있습니다.</p>
          <ol className="list-decimal pl-6 mt-2">
            <li>개인정보 열람요구</li>
            <li>오류 등이 있을 경우 정정 요구</li>
            <li>삭제요구</li>
            <li>처리정지 요구</li>
          </ol>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">5. 개인정보의 파기</h3>
          <p>회사는 원칙적으로 개인정보 처리목적이 달성된 경우에는 지체없이 해당 개인정보 파기합니다. 파기의 절차, 기한 및 방법은 다음과 같습니다.</p>
          <ul className="list-disc pl-6 mt-2">
            <li>파기절차: 이용자가 입력한 정보는 목적 달성 후 즉시 파기됩니다.</li>
            <li>파기방법: 전자적 파일 형태의 정보는 기록을 재생할 수 없는 기술적 방법을 사용합니다.</li>
          </ul>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">6. 구글 애드센스 및 광고 네트워크</h3>
          <p>본 웹사이트는 구글 애드센스(Google AdSense)를 포함한 제3자 광고를 게재할 수 있습니다. 광고 제공업체는 사용자에게 맞춤형 광고를 제공하기 위해 쿠키(Cookie) 파일과 같은 추적 기술을 사용할 수 있습니다. 사용자는 언제든지 브라우저 설정을 통해 쿠키를 거부하거나 삭제할 수 있습니다.</p>
        </section>

        <section className="text-sm mt-12 border-t border-white/20 pt-6">
          <p>공고일자: 2026년 5월 16일</p>
          <p>시행일자: 2026년 5월 16일</p>
        </section>
      </div>
    </div>
  );
};

export const TermsOfService: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-8 bg-black/40 rounded-xl border border-white/10 text-[var(--text-secondary)] leading-relaxed">
      <h2 className="text-3xl font-bold text-white mb-8 border-b border-white/20 pb-4">서비스 이용약관</h2>
      <div className="space-y-6">
        <section>
          <h3 className="text-xl font-bold text-white mb-2">제 1 조 (목적)</h3>
          <p>본 약관은 CueMaster AI(이하 "회사"라 합니다)가 제공하는 당구 시뮬레이션 웹서비스(이하 "서비스"라 합니다)의 이용과 관련하여 회사와 회원 간의 권리, 의무 및 책임사항, 기타 필요한 사항을 규정함을 목적으로 합니다.</p>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">제 2 조 (용어의 정의)</h3>
          <p>이 약관에서 사용하는 용어의 정의는 다음과 같습니다.</p>
          <ul className="list-disc pl-6 mt-2">
            <li>"서비스"라 함은 접속 가능한 유무선 단말기의 종류와 상관없이 회원이 이용할 수 있는 CueMaster AI 제반 서비스를 의미합니다.</li>
            <li>"이용자"라 함은 회사의 웹사이트에 접속하여 본 약관에 따라 회사가 제공하는 서비스를 받는 회원 및 비회원을 말합니다.</li>
          </ul>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">제 3 조 (약관의 게시와 개정)</h3>
          <p>① 회사는 이 약관의 내용을 회원이 쉽게 알 수 있도록 서비스 초기 화면에 게시합니다.</p>
          <p>② 회사는 "약관의 규제에 관한 법률", "정보통신망 이용촉진 및 정보보호 등에 관한 법률(이하 "정보통신망법")" 등 관련법을 위배하지 않는 범위에서 이 약관을 개정할 수 있습니다.</p>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">제 4 조 (서비스의 제공 등)</h3>
          <p>회사는 다음과 같은 서비스를 제공합니다.</p>
          <ul className="list-disc pl-6 mt-2">
            <li>물리 엔진 기반 3구, 4구, 포켓볼 시뮬레이션 게임</li>
            <li>AI 기반 당구 훈련 시스템</li>
            <li>당구 이론 및 시스템 정보 제공</li>
            <li>기타 회사가 추가 개발하거나 다른 회사와의 제휴계약 등을 통해 제공하는 서비스</li>
          </ul>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">제 5 조 (서비스의 변경)</h3>
          <p>회사는 상당한 이유가 있는 경우에 운영상, 기술상의 필요에 따라 제공하고 있는 전부 또는 일부 서비스를 변경할 수 있습니다. 변경될 서비스의 내용 및 제공일자 등에 대해서는 사전에 공지합니다.</p>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">제 6 조 (면책조항)</h3>
          <p>① 회사는 천재지변 또는 이에 준하는 불가항력으로 인하여 서비스를 제공할 수 없는 경우에는 서비스 제공에 관한 책임이 면제됩니다.</p>
          <p>② 회사는 이용자의 귀책사유로 인한 서비스 이용의 장애에 대하여 책임을 지지 않습니다.</p>
          <p>③ 회사는 웹사이트를 통해 제공되는 당구 이론이나 규칙에 대해 일체의 신뢰성이나 정확성을 보증하지 않으며, 이를 활용하여 발생하는 결과 및 손해에 대해 책임지지 않습니다.</p>
        </section>
      </div>
    </div>
  );
};

export const AboutUs: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-8 bg-black/40 rounded-xl border border-white/10 text-[var(--text-secondary)] leading-relaxed">
      <h2 className="text-3xl font-bold text-white mb-8 border-b border-white/20 pb-4">CueMaster AI 소개</h2>
      <div className="space-y-6">
        <section>
          <h3 className="text-xl font-bold text-[var(--accent-neon)] mb-2">Billiards Learning & Simulation</h3>
          <p>CueMaster AI는 실제 물리 엔진과 수학적 알고리즘을 바탕으로 제작된 고품질 웹 당구 시뮬레이션입니다. 남녀노소 누구나 온라인에서 쉽게 당구 (3구, 4구, 포켓볼)를 즐기고 배울 수 있도록 설계되었습니다.</p>
          <br/>
          <p>단순한 게임을 넘어 '파이브 앤 하프 시스템(Five and half system)', '플러스 투 시스템(Plus Two system)' 등 실전 당구 이론을 화면상에 구현하여, 실제 당구장에서 게임을 하는 것과 같이 연습하고 응용해볼 수 있는 훌륭한 교육 도구입니다.</p>
        </section>
        <section>
          <h3 className="text-xl font-bold text-white mb-2">Our Mission</h3>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>누구나 즐기는 당구:</strong> 복잡한 설치 없이 브라우저 환경에서 최적화된 시뮬레이션을 제공합니다.</li>
            <li><strong>데이터 기반 피드백:</strong> 내가 친 각도와 당점, 세기를 실시간 데이터로 보여주어 직관적인 학습을 돕습니다.</li>
            <li><strong>오락과 교육의 융합:</strong> 게임의 재미적 요소와 당구의 과학적 원리를 결합하여 최상의 시너지를 만듭니다.</li>
          </ul>
        </section>
        <section>
          <h3 className="text-xl font-bold text-white mb-2">Technology</h3>
          <p>본 웹 애플리케이션은 최신 웹 기술인 React 18, TypeScript, Tailwind CSS, 그리고 강력한 2D 물리 엔진을 사용하여 구축되었습니다. 모든 충돌 로직과 마찰력, 당점(Spin)의 시뮬레이션을 60FPS 이상의 부드러운 환경에서 구현합니다.</p>
        </section>
      </div>
    </div>
  );
};

export const ContactUs: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-8 bg-black/40 rounded-xl border border-white/10 text-[var(--text-secondary)] leading-relaxed">
      <h2 className="text-3xl font-bold text-white mb-8 border-b border-white/20 pb-4">문의하기</h2>
      <form action="https://formspree.io/f/mkopwvag" method="POST" className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-white mb-2">이름</label>
          <input type="text" name="name" required className="w-full bg-[#111] border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-[var(--accent-neon)] focus:ring-1 focus:ring-[var(--accent-neon)] transition-colors" />
        </div>
        <div>
          <label className="block text-sm font-medium text-white mb-2">이메일</label>
          <input type="email" name="email" required className="w-full bg-[#111] border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-[var(--accent-neon)] focus:ring-1 focus:ring-[var(--accent-neon)] transition-colors" />
        </div>
        <div>
          <label className="block text-sm font-medium text-white mb-2">문의 내용</label>
          <textarea name="message" required rows={7} className="w-full bg-[#111] border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-[var(--accent-neon)] focus:ring-1 focus:ring-[var(--accent-neon)] transition-colors resize-y"></textarea>
        </div>
        <button type="submit" className="w-full bg-[var(--accent-neon)] text-black font-bold py-3 rounded-lg hover:bg-emerald-400 transition-colors">
          전송하기
        </button>
      </form>
    </div>
  );
};
