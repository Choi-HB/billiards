import React from 'react';
import { Shield, FileText, Info, Mail, CheckCircle2, Lock, ExternalLink } from 'lucide-react';

export const PrivacyPolicy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-6 md:p-10 bg-[#161a1f] rounded-2xl border border-white/10 text-[var(--text-secondary)] leading-relaxed shadow-2xl">
      <div className="flex items-center gap-3 mb-6 border-b border-white/15 pb-4">
        <Shield className="w-8 h-8 text-[var(--accent-neon)]" />
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-white">개인정보처리방침 (Privacy Policy)</h2>
          <p className="text-xs text-[var(--text-secondary)]">CueMaster 서비스의 이용자 정보 보호 및 구글 애드센스 정책 안내</p>
        </div>
      </div>

      <div className="space-y-8 text-sm md:text-base">
        <section>
          <h3 className="text-lg md:text-xl font-bold text-white mb-3 flex items-center gap-2">
            <span className="text-[var(--accent-neon)]">01.</span> 총칙 및 기본 방침
          </h3>
          <p>
            CueMaster(이하 '서비스' 또는 '운영자')는 이용자의 개인정보를 매우 소중하게 생각하며, 「개인정보 보호법」, 「정보통신망 이용촉진 및 정보보호 등에 관한 법률」 및 Google AdSense 프로그램 정책을 엄격히 준수합니다. 본 방침을 통해 수집되는 데이터와 이용 목적, 그리고 쿠키(Cookie) 관리에 관한 이용자의 권리를 투명하게 공개합니다.
          </p>
        </section>

        <section className="bg-black/30 p-5 rounded-xl border border-white/5">
          <h3 className="text-lg md:text-xl font-bold text-white mb-3 flex items-center gap-2">
            <span className="text-[var(--accent-neon)]">02.</span> Google AdSense 및 쿠키(Cookie) 정책 (필수 고지)
          </h3>
          <p className="mb-3">
            본 웹사이트는 구글(Google LLC)이 제공하는 웹 광고 서비스인 <strong>Google AdSense</strong>를 게재하고 있습니다. 구글 및 제3자 광고 네트워크와의 광고 제공과 관련하여 다음과 같은 정책이 적용됩니다:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-white/90">
            <li>
              <strong>쿠키(Cookie)의 사용:</strong> 구글은 제3자 공급업체로서 쿠키를 사용하여 이용자가 본 사이트 및 인터넷상의 다른 웹사이트를 방문한 기록을 바탕으로 광고를 게재합니다.
            </li>
            <li>
              <strong>광고 쿠키의 활용:</strong> 구글의 광고 쿠키 사용으로 구글 및 그 파트너는 인터넷 방문 기록을 바탕으로 사용자에게 최적화된 맞춤형 광고를 제공할 수 있습니다.
            </li>
            <li>
              <strong>맞춤형 광고 게재 비활성화:</strong> 이용자는 <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" className="text-[var(--accent-neon)] underline font-semibold inline-flex items-center gap-1">구글 광고 설정 (Google Ads Settings) <ExternalLink className="w-3.5 h-3.5" /></a>을 방문하여 맞춤형 광고를 비활성화하거나 관심기반 광고 수신을 거부할 수 있습니다.
            </li>
            <li>
              또한 제3자 공급업체의 맞춤형 광고용 쿠키 사용을 원하지 않는 경우 <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-[var(--accent-neon)] underline font-semibold inline-flex items-center gap-1">www.aboutads.info <ExternalLink className="w-3.5 h-3.5" /></a> 웹사이트를 통해 비활성화할 수 있습니다.
            </li>
          </ul>
        </section>

        <section>
          <h3 className="text-lg md:text-xl font-bold text-white mb-3 flex items-center gap-2">
            <span className="text-[var(--accent-neon)]">03.</span> 수집하는 정보 및 수집 방법
          </h3>
          <p className="mb-2">운영자는 서비스 제공, 게임 시뮬레이션 환경 최적화, 웹 오류 디버깅을 위해 아래의 비식별 기술 데이터를 자동으로 수집할 수 있습니다:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>자동 수집 항목: 브라우저 종류, 운영체제(OS), 화면 해상도, 접속 일시, 참조 URL, 서비스 내 게임 진행 로그</li>
            <li>문의하기 이용 시 수집 항목: 문의 접수를 위해 작성자가 입력한 성명 및 이메일 주소, 문의 내용 (답변 완료 후 관련 법령에 따라 파기)</li>
            <li>문의 폼 전송 시: 입력한 성명·이메일·문의 내용은 문의 접수 및 답변을 위해 외부 폼 전송 서비스인 Formspree(https://formspree.io)를 통해 운영자에게 전달됩니다.</li>
          </ul>
        </section>

        <section>
          <h3 className="text-lg md:text-xl font-bold text-white mb-3 flex items-center gap-2">
            <span className="text-[var(--accent-neon)]">04.</span> 개인정보의 보유 및 파기 절차
          </h3>
          <p>
            운영자는 원칙적으로 개인정보 수집 및 이용 목적이 달성된 후에는 해당 정보를 지체 없이 파기합니다. 통신비밀보호법에 따른 웹사이트 로그 기록은 법정 보존 기간(3개월) 동안 안전하게 보관 후 전자적 복구가 불가능한 방법으로 영구 삭제됩니다.
          </p>
        </section>

        <section>
          <h3 className="text-lg md:text-xl font-bold text-white mb-3 flex items-center gap-2">
            <span className="text-[var(--accent-neon)]">05.</span> 이용자의 권리와 브라우저 쿠키 제어
          </h3>
          <p className="mb-2">이용자는 사용하는 웹 브라우저의 옵션을 조정하여 모든 쿠키를 허용하거나, 쿠키가 저장될 때마다 확인을 거치거나, 모든 쿠키의 저장을 거부할 수 있습니다:</p>
          <ul className="list-disc pl-6 space-y-1 text-sm">
            <li>Chrome: [설정] &gt; [개인정보 및 보안] &gt; [서드 파티 쿠키] 설정</li>
            <li>Safari: [환경설정] &gt; [크로스 사이트 추적 방지] 및 [모든 쿠키 차단] 설정</li>
            <li>Edge: [설정] &gt; [쿠키 및 사이트 권한] 설정</li>
          </ul>
        </section>

        <section>
          <h3 className="text-lg md:text-xl font-bold text-white mb-3 flex items-center gap-2">
            <span className="text-[var(--accent-neon)]">06.</span> 개인정보 보호 책임자 및 문의
          </h3>
          <p>
            개인정보 보호 관련 문의 및 불만 처리, 열람 청구는 아래의 담당 부서로 연락해 주시면 신속하고 성실하게 답변드리겠습니다.
          </p>
          <div className="mt-3 bg-black/40 p-4 rounded-lg border border-white/5 text-sm space-y-1">
            <p><strong>서비스명:</strong> CueMaster (https://billiards-efv.pages.dev/)</p>
            <p><strong>책임자 및 문의:</strong> CueMaster 운영팀 · <a href="/contact/" className="text-[var(--accent-neon)] underline font-semibold">문의하기 페이지</a>의 문의 양식</p>
            <p><strong>공고일자:</strong> 2026년 5월 16일 (최종 개정일: 2026년 12월 19일)</p>
          </div>
        </section>
      </div>
    </div>
  );
};

export const TermsOfService: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-6 md:p-10 bg-[#161a1f] rounded-2xl border border-white/10 text-[var(--text-secondary)] leading-relaxed shadow-2xl">
      <div className="flex items-center gap-3 mb-6 border-b border-white/15 pb-4">
        <FileText className="w-8 h-8 text-[var(--accent-neon)]" />
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-white">서비스 이용약관 (Terms of Service)</h2>
          <p className="text-xs text-[var(--text-secondary)]">CueMaster 당구 교육 및 시뮬레이터 이용에 관한 기본 규정</p>
        </div>
      </div>

      <div className="space-y-6 text-sm md:text-base">
        <section>
          <h3 className="text-lg font-bold text-white mb-2">제 1 조 (목적)</h3>
          <p>
            본 약관은 CueMaster(이하 "서비스")가 제공하는 물리 엔진 기반 당구 시뮬레이션 게임, 당구 이론 및 시스템 정보 제공 서비스의 이용 조건 및 절차, 권리와 의무 사항을 규정함을 목적으로 합니다.
          </p>
        </section>

        <section>
          <h3 className="text-lg font-bold text-white mb-2">제 2 조 (용어의 정의)</h3>
          <ul className="list-disc pl-6 space-y-1">
            <li>"이용자"란 본 웹사이트에 접속하여 본 약관에 따라 서비스를 이용하는 모든 방문객을 말합니다.</li>
            <li>"콘텐츠"란 서비스 내에서 제공되는 당구 2D 시뮬레이터, AI 대전, 쓰리쿠션 시스템 계산 공식, 가이드 문서, 이미지 및 음향 데이터를 의미합니다.</li>
          </ul>
        </section>

        <section>
          <h3 className="text-lg font-bold text-white mb-2">제 3 조 (서비스의 제공 및 변경)</h3>
          <p>
            1. 본 서비스는 모든 사용자에게 무료로 제공되는 교육 목적의 당구 시뮬레이션 및 이론 강좌 웹 애플리케이션입니다. 운영 비용 충당을 위해 Google AdSense 광고가 게재될 수 있습니다.<br />
            2. 운영자는 기술적 개선이나 콘텐츠 보강을 위해 서비스 내용을 사전 공지 후 변경할 수 있습니다.
          </p>
        </section>

        <section>
          <h3 className="text-lg font-bold text-white mb-2">제 4 조 (이용자의 의무 및 금지행위)</h3>
          <p>이용자는 다음 각 호의 행위를 하여서는 안 됩니다:</p>
          <ul className="list-disc pl-6 space-y-1 mt-2">
            <li>서비스 서버 및 네트워크에 비정상적인 트래픽을 유발하는 자동화 스크립트 실행</li>
            <li>서비스의 소스 코드나 지적재산권을 무단으로 복제, 리버스 엔지니어링하여 불법 유포하는 행위</li>
            <li>타인의 명의를 도용하여 문의하거나 허위 사실을 유포하는 행위</li>
          </ul>
        </section>

        <section>
          <h3 className="text-lg font-bold text-white mb-2">제 5 조 (면책조항)</h3>
          <p>
            1. 본 서비스에서 제공하는 쓰리쿠션 시스템(파이브 앤 하프, 플러스 투 등) 수치와 물리 시뮬레이션은 수학적 근사 모델에 기반하며, 실제 현장 당구대(천의 상태, 습도, 초크 등)의 환경에 따라 결과가 다를 수 있습니다.<br />
            2. 운영자는 천재지변, 서비스 점검 등으로 인한 일시적 서비스 중단에 대해 책임을 지지 않습니다.
          </p>
        </section>
      </div>
    </div>
  );
};

export const AboutUs: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-6 md:p-10 bg-[#161a1f] rounded-2xl border border-white/10 text-[var(--text-secondary)] leading-relaxed shadow-2xl">
      <div className="flex items-center gap-3 mb-6 border-b border-white/15 pb-4">
        <Info className="w-8 h-8 text-[var(--accent-neon)]" />
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-white">CueMaster 서비스 소개 (About Us)</h2>
          <p className="text-xs text-[var(--text-secondary)]">스마트 물리 엔진 기반 당구 연습 & 정통 시스템 이론 교육 플랫폼</p>
        </div>
      </div>

      <div className="space-y-6 text-sm md:text-base">
        <section>
          <h3 className="text-lg md:text-xl font-bold text-[var(--accent-neon)] mb-2">
            개발 목적 및 교육 철학
          </h3>
          <p>
            당구는 고도의 기하학, 물리학, 그리고 멘탈 관리가 융합된 과학적 스포츠입니다. 하지만 많은 초보자와 아마추어 동호인들은 
            복잡한 다이아몬드 시스템 공식(파이브 앤 하프, 플러스 시스템 등)이나 공의 회전(당점)에 따른 분리각 변화를 머릿속으로 시각화하는 데 큰 어려움을 겪습니다.
          </p>
          <p className="mt-2">
            <strong>CueMaster</strong>는 누구나 웹 브라우저에서 별도의 프로그램 설치 없이 3구(쓰리쿠션), 4구(캐롬), 포켓볼(에이트볼)을 
            직접 조작하며 물리적 충돌 메커니즘을 체험하고, 이론 강좌와 결합하여 실력을 비약적으로 향상시킬 수 있도록 기획·개발되었습니다.
          </p>
        </section>

        <section className="grid md:grid-cols-3 gap-4 pt-2">
          <div className="bg-black/30 p-4 rounded-xl border border-white/5">
            <h4 className="text-white font-bold mb-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-neon)]" /> 정밀 2D 물리 엔진
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              탄성 충돌 보존 법칙, 구름 마찰 계수, 쿠션의 반발력 및 회전 스핀(English) 반사각 변화를 실시간으로 연산합니다.
            </p>
          </div>
          <div className="bg-black/30 p-4 rounded-xl border border-white/5">
            <h4 className="text-white font-bold mb-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-neon)]" /> AI 알고리즘 매치
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              초급부터 고급까지 다양한 난이도의 가상 AI와 맞대결을 펼치며 자신의 실력을 객관적으로 점검할 수 있습니다.
            </p>
          </div>
          <div className="bg-black/30 p-4 rounded-xl border border-white/5">
            <h4 className="text-white font-bold mb-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-neon)]" /> 정통 당구 시스템 교재
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              한국 및 국제 표준 당구 규칙, 당구 용어 순화 사전, 쓰리쿠션 계산 공식 매뉴얼을 체계적으로 수록했습니다.
            </p>
          </div>
        </section>

        <section>
          <h3 className="text-lg md:text-xl font-bold text-white mb-2">콘텐츠 품질 관리 및 피드백</h3>
          <p>
            CueMaster는 이용자 여러분의 피드백을 바탕으로 시스템 공식의 정확도와 물리 엔진 시뮬레이션의 감도를 지속적으로 업데이트하고 있습니다. 당구 동호인 및 입문자 모두에게 신뢰받는 최고의 무료 당구 학습 플랫폼이 되도록 최선을 다하겠습니다.
          </p>
        </section>
      </div>
    </div>
  );
};

export const ContactUs: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-6 md:p-10 bg-[#161a1f] rounded-2xl border border-white/10 text-[var(--text-secondary)] leading-relaxed shadow-2xl">
      <div className="flex items-center gap-3 mb-6 border-b border-white/15 pb-4">
        <Mail className="w-8 h-8 text-[var(--accent-neon)]" />
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-white">문의하기 및 고객 지원 (Contact Us)</h2>
          <p className="text-xs text-[var(--text-secondary)]">의견, 시스템 오차 제보, 제휴 및 건의사항 접수</p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-black/40 p-4 rounded-xl border border-white/5">
          <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">문의 접수</p>
          <p className="text-white font-bold mt-1 text-sm">아래 문의 양식 (Formspree)</p>
        </div>
        <div className="bg-black/40 p-4 rounded-xl border border-white/5">
          <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">답변 소요 시간</p>
          <p className="text-white font-bold mt-1 text-sm">영업일 기준 24~48시간 이내</p>
        </div>
        <div className="bg-black/40 p-4 rounded-xl border border-white/5">
          <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">서비스 상태</p>
          <p className="text-[var(--accent-neon)] font-bold mt-1 text-sm">정상 운영 중 (Active)</p>
        </div>
      </div>

      <form action="https://formspree.io/f/mkopwvag" method="POST" aria-label="문의하기 양식" className="space-y-5">
        <div>
          <label htmlFor="contact-name" className="block text-sm font-semibold text-white mb-2">보내시는 분 성함 또는 닉네임</label>
          <input
            id="contact-name"
            type="text"
            name="name"
            autoComplete="name"
            placeholder="홍길동"
            required
            className="w-full bg-[#0e1217] border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-[var(--accent-neon)] transition-colors"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-sm font-semibold text-white mb-2">답변 받으실 이메일 주소</label>
          <input
            id="contact-email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="your-email@example.com"
            required
            className="w-full bg-[#0e1217] border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-[var(--accent-neon)] transition-colors"
          />
        </div>
        <div>
          <label htmlFor="contact-message" className="block text-sm font-semibold text-white mb-2">문의 내용</label>
          <textarea
            id="contact-message"
            name="message"
            placeholder="당구 시스템 이론에 대한 질문, 물리 엔진 피드백, 개선 아이디어 등을 자유롭게 작성해주세요."
            required
            rows={6}
            className="w-full bg-[#0e1217] border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-[var(--accent-neon)] transition-colors resize-y"
          ></textarea>
        </div>
        <button
          type="submit"
          className="w-full py-3.5 bg-[var(--accent-neon)] text-black font-extrabold rounded-lg hover:bg-emerald-400 transition-all shadow-lg hover:shadow-[0_0_20px_rgba(74,222,128,0.4)]"
        >
          문의 메시지 전송하기
        </button>
      </form>
      <p className="text-xs text-[var(--text-secondary)] mt-5 leading-relaxed">
        문의 양식 전송에는 외부 폼 전송 서비스 Formspree가 사용되며, 입력하신 정보는 문의 접수 및 답변 목적으로만 사용됩니다. 자세한 내용은{' '}
        <a href="/privacy/" className="text-[var(--accent-neon)] underline font-semibold">개인정보처리방침</a>을 참고해 주세요.
      </p>
    </div>
  );
};
