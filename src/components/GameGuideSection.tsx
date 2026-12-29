import React from 'react';
import {
  Compass,
  Zap,
  CheckCircle2,
  ArrowRight,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  Trophy,
  MousePointer,
  HelpCircle,
  ListChecks
} from 'lucide-react';
import { GameType } from '../types';

interface GameGuideSectionProps {
  gameType: GameType;
  onOpenTheory: () => void;
}

type GuideRule = {
  body: string[];
  note: string;
};

type GuideStrategy = {
  title: string;
  body: string;
};

const GUIDE: {
  kicker: string;
  titles: Record<GameType, string>;
  theoryButton: string;
  rulesTitle: Record<GameType, string>;
  rules: Record<GameType, GuideRule>;
  controlsTitle: string;
  controls: string[];
  strategies: Record<GameType, GuideStrategy[]>;
  glanceTitle: string;
  glance: string[];
  faqTitle: string;
  faqSub: string;
  faq: { q: string; a: string }[];
} = {
  kicker: '실전 당구 완벽 가이드 & 조작 매뉴얼',
  titles: {
    '3ball': '3구 (쓰리쿠션) 경기 규칙 & 실전 공략 가이드',
    '4ball': '4구 (캐롬) 경기 규칙 & 모아치기 비법 가이드',
    '8ball': '포켓볼 (에이트볼) 경기 규칙 & 브레이크 샷 가이드',
  },
  theoryButton: '정통 당구 이론 교재 보기',
  rulesTitle: {
    '3ball': '3구 경기 규칙 및 승리 조건',
    '4ball': '4구 경기 규칙 및 승리 조건',
    '8ball': '포켓볼 경기 규칙 및 승리 조건',
  },
  rules: {
    '3ball': {
      body: [
        '**득점 조건:** 내 수구로 두 개의 목적구를 맞히기 전에 **쿠션에 3회 이상** 접촉해야 1점 득점입니다.',
        '**승리 조건:** 실전 연습에서는 연속 득점을 훈련하며, AI 매치에서는 먼저 **10점**을 달성하는 쪽이 승리합니다.',
      ],
      note: "두 적구를 맞히기 전 3쿠션을 먼저 맞히는 '빈쿠션 뱅크샷'도 유효한 득점으로 인정됩니다.",
    },
    '4ball': {
      body: [
        '**득점 조건:** 내 수구(흰 공 또는 노란 공)로 **빨간 공 2개를 모두 맞히면** 1점을 획득합니다.',
        '**승리 조건:** AI 대전 시 먼저 **10점**을 달성하면 승리합니다.',
      ],
      note: '상대방의 수구를 맞히면 파울 처리되어 턴이 넘어가므로 적구 두 개만 정확히 노려야 합니다.',
    },
    '8ball': {
      body: [
        '**득점 조건:** 목적구(1~7번 또는 9~15번)를 포켓에 넣으면 1점씩 가산됩니다.',
        '**승리 조건:** 7점을 먼저 모은 후 **검은색 8번 공**을 포켓에 넣으면 즉시 승리합니다.',
      ],
      note: '주의: 7점을 채우기 전에 8번 공을 넣거나, 마지막 샷에서 흰 공이 함께 빠지면 즉시 패배합니다.',
    },
  },
  controlsTitle: '게임 조작 방법 (Controls)',
  controls: [
    '화면의 흰 공(수구)을 **드래그**하여 조준선을 회전시키세요. (← → 방향키로 0.1° 미세 조준 가능)',
    '우측 패널의 **SIDE(당점 컨트롤러)** 빨간 점을 움직여 공의 상단(밀어치기), 하단(끌어치기), 좌우(회전)를 설정하세요.',
    '하단의 **Power Bar(파워 슬라이더)**로 타격 강도를 조절한 뒤 **SHOOT** 버튼을 누르면 발사됩니다.',
  ],
  strategies: {
    '3ball': [
      {
        title: '제1적구 두께와 키스(쫑) 방지',
        body: "3구 득점 실패의 70%는 두 목적구가 충돌하는 '키스'에서 발생합니다. 수구의 진로와 제1적구가 튕겨나가는 90도 분리각을 사전에 예측하여 1/2 두께 또는 1/4 두께를 선택해 적구를 먼저 코너 쪽으로 보내는 훈련이 필수적입니다.",
      },
      {
        title: '파이브 앤 하프 공식 적용',
        body: '수구가 장쿠션 50 포인트에서 출발하여 단쿠션 30 포인트를 통과해야 할 때는 상단 20 포인트를 2시 반 방향 3팁 회전으로 부드럽게 밀어쳐야 합니다. CueMaster 시뮬레이터에서 궤적을 눈으로 확인하며 스트로크 세기 감각을 익히세요.',
      },
      {
        title: '반발력과 팔로스루 스트로크',
        body: "쿠션 고무에 부딪힐 때 공의 회전력이 살아있으려면 큐를 끊어 치지 않고 끝까지 자연스럽게 밀어주는 팔로스루 스트로크가 중요합니다. 힘이 너무 강하면 반사각이 짧아지는 '솟구침 현상'이 일어납니다.",
      },
    ],
    '4ball': [
      {
        title: '모아치기(세리)의 기초',
        body: "4구의 핵심은 단순히 1점을 내는 것이 아니라, 득점 직후 두 빨간 공이 수구와 가까운 거리에 머물도록 힘을 조절하는 것입니다. 제1적구에 힘을 70% 전달하고 수구는 힘을 빼는 '죽여치기' 기술이 고득점의 열쇠입니다.",
      },
      {
        title: '끌어치기(Draw)와 밀어치기(Follow)',
        body: '두 적구의 각도가 90도보다 예각일 때는 하단 6시 당점을 강하게 쳐서 수구를 뒤로 끌어와야 하며, 둔각일 때는 상단 12시 당점으로 밀어쳐서 적구를 따라가며 두 번째 공을 터치합니다.',
      },
      {
        title: '포지션 안전 플레이',
        body: '상대방의 수구를 건드리거나 적구를 하나도 맞히지 못하면 벌점 혹은 턴을 넘기게 됩니다. 무리한 공략 대신 안전한 쿠션 경로를 확보하고, 적구들이 쿠션 레일 근처에 모이도록 설계하세요.',
      },
    ],
    '8ball': [
      {
        title: '파워 브레이크 샷의 정석',
        body: '초구 브레이크 시 중앙 1번 공을 정확히 정면으로 강타해야 15개의 목적구가 테이블 전체로 시원하게 분산됩니다. 수구가 튀어 테이블 밖으로 나가거나 코너 포켓에 스크래치(빠짐)되지 않도록 중심 타격을 유지하세요.',
      },
      {
        title: '포지션 플레이 & 다음 샷 설계',
        body: '현재 넣기 쉬운 공만 보기보다, 목적구를 포켓에 넣은 뒤 수구가 다음 공을 공략하기 가장 편한 위치에 멈추도록 쿠션 반사와 당점 스핀을 미리 계산하는 전략적 사고가 승률을 좌우합니다.',
      },
      {
        title: '블랙 8번 공 승패 룰 주의사항',
        body: '자신의 목적구 7개를 모두 포켓에 넣기 전에 8번 공을 넣으면 그 즉시 패배합니다. 마지막 8번 공을 넣을 때 수구(흰 공)가 함께 포켓으로 들어가도 즉시 패배하므로 마지막 샷은 정밀한 힘 조절이 생명입니다.',
      },
    ],
  },
  glanceTitle: 'CueMaster 한눈에 보기',
  glance: [
    '**무료 · 회원가입 없음** — 로그인 없이 브라우저에서 바로 플레이',
    '**설치 불필요** — PC·스마트폰 웹 브라우저에서 동작',
    '**3종목 지원** — 3구(쓰리쿠션) · 4구(캐롬) · 포켓볼(에이트볼)',
    '**AI 매치** — 3구·4구는 10점 선취, 포켓볼은 7점 + 8번 공 선취 시 승리',
    '**당구 이론 교재** — 쓰리쿠션 시스템, 충돌 물리학, 규칙, 용어, FAQ',
  ],
  faqTitle: '자주 묻는 질문 (FAQ)',
  faqSub: 'CueMaster 이용과 당구 규칙에 대해 자주 묻는 질문입니다.',
  faq: [
    {
      q: 'CueMaster는 무료인가요? 회원가입이나 설치가 필요한가요?',
      a: '네, CueMaster는 무료로 이용할 수 있으며 회원가입·로그인·프로그램 설치가 필요 없습니다. PC와 스마트폰의 웹 브라우저에서 바로 실행됩니다.',
    },
    {
      q: '어떤 당구 종목을 연습할 수 있나요?',
      a: '3구(쓰리쿠션), 4구(캐롬), 포켓볼(에이트볼) 세 종목을 지원합니다. 실전 연습 화면 상단의 종목 버튼으로 언제든 전환할 수 있습니다.',
    },
    {
      q: 'AI 매치는 어떻게 진행되나요?',
      a: '실전 연습과 같은 규칙으로 가상 AI와 1:1 대결을 진행합니다. 3구·4구에서는 먼저 10점을 얻은 쪽이, 포켓볼에서는 목적구 7개를 모두 넣은 뒤 8번 공을 넣은 쪽이 승리합니다.',
    },
    {
      q: '파이브 앤 하프 시스템의 기본 공식은 무엇인가요?',
      a: "'수구수 − 제3쿠션수 = 제1쿠션수'입니다. 예를 들어 수구가 50 포인트에 있고 제3쿠션 목표가 30 포인트라면 제1쿠션은 20 포인트가 됩니다.",
    },
    {
      q: '90도 분리각 법칙이란 무엇인가요?',
      a: '무회전 중심타로 정지한 제1적구를 비스듬히 맞히면, 충돌 후 수구와 적구가 각각 진행하는 두 방향의 사잇각은 90도가 됩니다.',
    },
    {
      q: '스마트폰에서도 플레이할 수 있나요?',
      a: '네. 모바일 브라우저에서도 터치 드래그로 조준하고 화면 하단의 컨트롤로 당점과 파워를 조절해 플레이할 수 있습니다.',
    },
  ],
};

const RichText: React.FC<{
  text: string;
  boldClassName?: string;
}> = ({ text, boldClassName }) => {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className={boldClassName}>
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};

export const GameGuideSection: React.FC<GameGuideSectionProps> = ({ gameType, onOpenTheory }) => {
  const rules = GUIDE.rules[gameType];
  const strategies = GUIDE.strategies[gameType];

  const strategyIcons: React.ReactNode[] =
    gameType === '3ball'
      ? [
          <CheckCircle2 key="i0" className="w-4 h-4 text-emerald-400" />,
          <Compass key="i1" className="w-4 h-4 text-emerald-400" />,
          <Zap key="i2" className="w-4 h-4 text-emerald-400" />,
        ]
      : gameType === '4ball'
      ? [
          <CheckCircle2 key="i0" className="w-4 h-4 text-yellow-400" />,
          <Zap key="i1" className="w-4 h-4 text-yellow-400" />,
          <ShieldCheck key="i2" className="w-4 h-4 text-yellow-400" />,
        ]
      : [
          <CheckCircle2 key="i0" className="w-4 h-4 text-cyan-400" />,
          <Zap key="i1" className="w-4 h-4 text-cyan-400" />,
          <ShieldCheck key="i2" className="w-4 h-4 text-cyan-400" />,
        ];

  return (
    <section
      id="guide"
      aria-labelledby="game-guide-title"
      className="w-full bg-[#161a1f] p-6 md:p-8 rounded-2xl border border-white/10 text-[var(--text-secondary)] space-y-8 select-text shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-neon)] uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{GUIDE.kicker}</span>
          </div>
          <h2 id="game-guide-title" className="text-xl md:text-2xl font-bold text-white">
            {GUIDE.titles[gameType]}
          </h2>
        </div>
        <div className="self-start md:self-auto flex flex-wrap gap-2 shrink-0">
          <a
            href="/guide/"
            className="px-4 py-2.5 bg-[var(--accent-neon)]/10 hover:bg-[var(--accent-neon)]/20 text-white border border-[var(--accent-neon)]/30 rounded-xl text-xs font-bold flex items-center gap-2 transition-all"
          >
            <BookOpen className="w-4 h-4 text-[var(--accent-neon)]" />
            <span>주제별 가이드 12편 전체 보기</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
          <button
            onClick={onOpenTheory}
            className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 hover:border-[var(--accent-neon)]"
          >
            <BookOpen className="w-4 h-4 text-[var(--accent-neon)]" />
            <span>{GUIDE.theoryButton}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2-Column: Quick Rules & Controls */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Rules & Goal */}
        <div className="bg-black/30 p-5 rounded-xl border border-white/5 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-yellow-400" />
            {GUIDE.rulesTitle[gameType]}
          </h3>
          <div className="text-xs md:text-sm leading-relaxed space-y-2">
            {rules.body.map((paragraph, idx) => (
              <p key={idx}>
                <RichText
                  text={paragraph}
                  boldClassName={idx === 0 ? 'text-white' : 'text-[var(--accent-neon)]'}
                />
              </p>
            ))}
            <p className={`text-xs ${gameType === '8ball' ? 'text-red-400/80' : 'text-white/60'}`}>
              {rules.note}
            </p>
          </div>
        </div>

        {/* Detailed Controls */}
        <div className="bg-black/30 p-5 rounded-xl border border-white/5 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <MousePointer className="w-4 h-4 text-[var(--accent-neon)]" />
            {GUIDE.controlsTitle}
          </h3>
          <ul className="text-xs md:text-sm space-y-2.5">
            {GUIDE.controls.map((line, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <ChevronRight className="w-3.5 h-3.5 text-[var(--accent-neon)] mt-0.5 shrink-0" />
                <span>
                  <RichText text={line} boldClassName="text-white" />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Mode Specific Strategies */}
      <div id="guide-strategies" className="grid md:grid-cols-3 gap-6">
        {strategies.map((strategy, idx) => (
          <div key={idx} className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              {strategyIcons[idx]}
              {strategy.title}
            </h4>
            <p className="text-xs leading-relaxed">{strategy.body}</p>
          </div>
        ))}
      </div>

      {/* CueMaster at a Glance (GEO fact summary) */}
      <div
        id="glance"
        aria-labelledby="glance-title"
        className="bg-black/30 p-5 rounded-xl border border-white/5 space-y-3"
      >
        <h3 id="glance-title" className="text-base font-bold text-white flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-[var(--accent-neon)]" />
          {GUIDE.glanceTitle}
        </h3>
        <ul className="grid md:grid-cols-2 gap-x-6 gap-y-2 text-xs md:text-sm leading-relaxed">
          {GUIDE.glance.map((fact, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-neon)] mt-1 shrink-0" />
              <span>
                <RichText text={fact} boldClassName="text-white" />
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* FAQ (SEO / GEO structured content) */}
      <div id="faq" aria-labelledby="faq-title" className="space-y-4">
        <div className="border-b border-white/10 pb-3">
          <h3 id="faq-title" className="text-base font-bold text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[var(--accent-neon)]" />
            {GUIDE.faqTitle}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-1">{GUIDE.faqSub}</p>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {GUIDE.faq.map((item, idx) => (
            <article
              key={idx}
              className="bg-black/40 p-4 rounded-xl border border-white/5 space-y-1.5"
            >
              <h4 className="text-sm font-bold text-white flex items-start gap-2 leading-snug">
                <span className="text-[var(--accent-neon)] font-mono shrink-0">Q{idx + 1}.</span>
                <span>{item.q}</span>
              </h4>
              <p className="text-xs md:text-sm leading-relaxed pl-7">{item.a}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
