import React from 'react';
import { 
  Target, 
  Compass, 
  Zap, 
  CheckCircle2, 
  ArrowRight, 
  BookOpen, 
  ShieldCheck, 
  Info, 
  ChevronRight,
  Sparkles,
  Trophy,
  MousePointer
} from 'lucide-react';
import { GameType } from '../types';

interface GameGuideSectionProps {
  gameType: GameType;
  onOpenTheory: () => void;
}

export const GameGuideSection: React.FC<GameGuideSectionProps> = ({ gameType, onOpenTheory }) => {
  return (
    <section className="w-full bg-[#161a1f] p-6 md:p-8 rounded-2xl border border-white/10 text-[var(--text-secondary)] space-y-8 select-text shadow-xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-neon)] uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>실전 당구 완벽 가이드 & 조작 매뉴얼</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-white">
            {gameType === '3ball' && '3구 (쓰리쿠션) 경기 규칙 & 실전 공략 가이드'}
            {gameType === '4ball' && '4구 (캐롬) 경기 규칙 & 모아치기 비법 가이드'}
            {gameType === '8ball' && '포켓볼 (에이트볼) 경기 규칙 & 브레이크 샷 가이드'}
          </h2>
        </div>
        <button
          onClick={onOpenTheory}
          className="self-start md:self-auto px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 hover:border-[var(--accent-neon)]"
        >
          <BookOpen className="w-4 h-4 text-[var(--accent-neon)]" />
          <span>정통 당구 이론 교재 보기</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2-Column: Quick Rules & Controls */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Rules & Goal */}
        <div className="bg-black/30 p-5 rounded-xl border border-white/5 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-yellow-400" />
            {gameType === '3ball' ? '3구 경기 규칙 및 승리 조건' : gameType === '4ball' ? '4구 경기 규칙 및 승리 조건' : '포켓볼 경기 규칙 및 승리 조건'}
          </h3>
          <div className="text-xs md:text-sm leading-relaxed space-y-2">
            {gameType === '3ball' && (
              <>
                <p><strong className="text-white">득점 조건:</strong> 내 수구로 두 개의 목적구를 맞히기 전에 <strong className="text-[var(--accent-neon)]">쿠션에 3회 이상</strong> 접촉해야 1점 득점입니다.</p>
                <p><strong className="text-white">승리 조건:</strong> 실전 연습에서는 연속 득점을 훈련하며, AI 매치에서는 먼저 <strong className="text-[var(--accent-neon)]">10점</strong>을 달성하는 쪽이 승리합니다.</p>
                <p className="text-white/60 text-xs">두 적구를 맞히기 전 3쿠션을 먼저 맞히는 '빈쿠션 뱅크샷'도 유효한 득점으로 인정됩니다.</p>
              </>
            )}
            {gameType === '4ball' && (
              <>
                <p><strong className="text-white">득점 조건:</strong> 내 수구(흰 공 또는 노란 공)로 <strong className="text-[var(--accent-neon)]">빨간 공 2개를 모두 맞히면</strong> 1점을 획득합니다.</p>
                <p><strong className="text-white">승리 조건:</strong> AI 대전 시 먼저 <strong className="text-[var(--accent-neon)]">10점</strong>을 달성하면 승리합니다.</p>
                <p className="text-white/60 text-xs">상대방의 수구를 맞히면 파울 처리되어 턴이 넘어가므로 적구 두 개만 정확히 노려야 합니다.</p>
              </>
            )}
            {gameType === '8ball' && (
              <>
                <p><strong className="text-white">득점 조건:</strong> 목적구(1~7번 또는 9~15번)를 포켓에 넣으면 1점씩 가산됩니다.</p>
                <p><strong className="text-white">승리 조건:</strong> 7점을 먼저 모은 후 <strong className="text-[var(--accent-neon)]">검은색 8번 공</strong>을 포켓에 넣으면 즉시 승리합니다.</p>
                <p className="text-red-400/80 text-xs">주의: 7점을 채우기 전에 8번 공을 넣거나, 마지막 샷에서 흰 공이 함께 빠지면 즉시 패배합니다.</p>
              </>
            )}
          </div>
        </div>

        {/* Detailed Controls */}
        <div className="bg-black/30 p-5 rounded-xl border border-white/5 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <MousePointer className="w-4 h-4 text-[var(--accent-neon)]" />
            게임 조작 방법 (Controls)
          </h3>
          <ul className="text-xs md:text-sm space-y-2.5">
            <li className="flex items-start gap-2">
              <ChevronRight className="w-3.5 h-3.5 text-[var(--accent-neon)] mt-0.5 shrink-0" />
              <span>화면의 흰 공(수구)을 <strong>드래그</strong>하여 조준선을 회전시키세요. (<kbd className="bg-white/10 px-1.5 py-0.5 rounded text-[11px] font-mono text-white">&larr;</kbd> <kbd className="bg-white/10 px-1.5 py-0.5 rounded text-[11px] font-mono text-white">&rarr;</kbd> 방향키로 0.1° 미세 조준 가능)</span>
            </li>
            <li className="flex items-start gap-2">
              <ChevronRight className="w-3.5 h-3.5 text-[var(--accent-neon)] mt-0.5 shrink-0" />
              <span>우측 패널의 <strong>SIDE(당점 컨트롤러)</strong> 빨간 점을 움직여 공의 상단(밀어치기), 하단(끌어치기), 좌우(회전)를 설정하세요.</span>
            </li>
            <li className="flex items-start gap-2">
              <ChevronRight className="w-3.5 h-3.5 text-[var(--accent-neon)] mt-0.5 shrink-0" />
              <span>하단의 <strong>Power Bar(파워 슬라이더)</strong>로 타격 강도를 조절한 뒤 <strong className="text-white bg-[var(--accent-neon)]/20 px-1 rounded text-emerald-300">SHOOT</strong> 버튼을 누르면 발사됩니다.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Mode Specific Strategies */}
      {gameType === '3ball' && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 제1적구 두께와 키스(쫑) 방지
            </h4>
            <p className="text-xs leading-relaxed">
              3구 득점 실패의 70%는 두 목적구가 충돌하는 '키스'에서 발생합니다. 수구의 진로와 제1적구가 튕겨나가는 90도 분리각을 사전에 예측하여 
              1/2 두께 또는 1/4 두께를 선택해 적구를 먼저 코너 쪽으로 보내는 훈련이 필수적입니다.
            </p>
          </div>

          <div className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-400" /> 파이브 앤 하프 공식 적용
            </h4>
            <p className="text-xs leading-relaxed">
              수구가 장쿠션 50 포인트에서 출발하여 단쿠션 30 포인트를 통과해야 할 때는 상단 20 포인트를 2시 반 방향 3팁 회전으로 부드럽게 밀어쳐야 합니다. 
              CueMaster 시뮬레이터에서 궤적을 눈으로 확인하며 스트로크 세기 감각을 익히세요.
            </p>
          </div>

          <div className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" /> 반발력과 팔로스루 스트로크
            </h4>
            <p className="text-xs leading-relaxed">
              쿠션 고무에 부딪힐 때 공의 회전력이 살아있으려면 큐를 끊어 치지 않고 끝까지 자연스럽게 밀어주는 팔로스루 스트로크가 중요합니다. 
              힘이 너무 강하면 반사각이 짧아지는 '솟구침 현상'이 일어납니다.
            </p>
          </div>
        </div>
      )}

      {gameType === '4ball' && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-yellow-400" /> 모아치기(세리)의 기초
            </h4>
            <p className="text-xs leading-relaxed">
              4구의 핵심은 단순히 1점을 내는 것이 아니라, 득점 직후 두 빨간 공이 수구와 가까운 거리에 머물도록 힘을 조절하는 것입니다. 
              제1적구에 힘을 70% 전달하고 수구는 힘을 빼는 '죽여치기' 기술이 고득점의 열쇠입니다.
            </p>
          </div>

          <div className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-400" /> 끌어치기(Draw)와 밀어치기(Follow)
            </h4>
            <p className="text-xs leading-relaxed">
              두 적구의 각도가 90도보다 예각일 때는 하단 6시 당점을 강하게 쳐서 수구를 뒤로 끌어와야 하며, 
              둔각일 때는 상단 12시 당점으로 밀어쳐서 적구를 따라가며 두 번째 공을 터치합니다.
            </p>
          </div>

          <div className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-yellow-400" /> 포지션 안전 플레이
            </h4>
            <p className="text-xs leading-relaxed">
              상대방의 수구를 건드리거나 적구를 하나도 맞히지 못하면 벌점 혹은 턴을 넘기게 됩니다. 
              무리한 공략 대신 안전한 쿠션 경로를 확보하고, 적구들이 쿠션 레일 근처에 모이도록 설계하세요.
            </p>
          </div>
        </div>
      )}

      {gameType === '8ball' && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" /> 파워 브레이크 샷의 정석
            </h4>
            <p className="text-xs leading-relaxed">
              초구 브레이크 시 중앙 1번 공을 정확히 정면으로 강타해야 15개의 목적구가 테이블 전체로 시원하게 분산됩니다. 
              수구가 튀어 테이블 밖으로 나가거나 코너 포켓에 스크래치(빠짐)되지 않도록 중심 타격을 유지하세요.
            </p>
          </div>

          <div className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" /> 포지션 플레이 & 다음 샷 설계
            </h4>
            <p className="text-xs leading-relaxed">
              현재 넣기 쉬운 공만 보기보다, 목적구를 포켓에 넣은 뒤 수구가 다음 공을 공략하기 가장 편한 위치에 멈추도록 
              쿠션 반사와 당점 스핀을 미리 계산하는 전략적 사고가 승률을 좌우합니다.
            </p>
          </div>

          <div className="bg-black/40 p-5 rounded-xl border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" /> 블랙 8번 공 승패 룰 주의사항
            </h4>
            <p className="text-xs leading-relaxed">
              자신의 목적구 7개를 모두 포켓에 넣기 전에 8번 공을 넣으면 그 즉시 패배합니다. 
              마지막 8번 공을 넣을 때 수구(흰 공)가 함께 포켓으로 들어가도 즉시 패배하므로 마지막 샷은 정밀한 힘 조절이 생명입니다.
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
