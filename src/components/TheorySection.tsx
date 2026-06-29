import React from 'react';
import { BookOpen, Target, Zap, Info, Compass, ArrowRightCircle } from 'lucide-react';
import { motion } from 'motion/react';

const TheorySection: React.FC = () => {
  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-8 flex flex-col gap-12 bg-[#1a1e23]/80 rounded-2xl shadow-xl overflow-hidden pb-32">
      <div className="text-center space-y-4 pt-8">
         <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight">당구 이론 종합 마스터 가이드</h2>
         <p className="text-[var(--text-secondary)] text-lg max-w-2xl mx-auto">기본적인 룰부터 고급 쓰리쿠션 시스템, 역학적 원리까지. CueMaster AI가 제공하는 궁극의 빌리어드 이론을 학습해보세요.</p>
      </div>

      <section className="bg-black/40 p-8 rounded-2xl border border-white/5 relative overflow-hidden">
        <h3 className="text-2xl font-bold text-[var(--accent-neon)] flex items-center gap-3 mb-6">
          <BookOpen className="w-7 h-7" /> 당구의 기본 종류와 게임 규칙
        </h3>
        
        <div className="grid md:grid-cols-3 gap-6">
          <div className="space-y-3">
            <h4 className="text-xl font-bold text-white mb-2">4구 (Four Ball)</h4>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              가장 널리 즐기는 대중적인 게임입니다. 흰 공 1개, 노란 공 1개(두 명의 플레이어 수구), 그리고 빨간 공 2개로 진행됩니다. 자신의 수구(흰 공 혹은 노란 공)를 쳐서 <strong>나머지 빨간 공 2개를 모두 맞히면 1점</strong>을 획득합니다. 만약 다른 플레이어의 수구를 맞히거나 아무 공도 맞히지 못하면 패널티가 주어집니다. 4구 게임의 핵심은 두 적구를 칠 수 있는 쉬운 위치로 몰아넣는 <strong>'모아치기(세리)'</strong> 포지션 플레이입니다.
            </p>
          </div>
          
          <div className="space-y-3">
            <h4 className="text-xl font-bold text-white mb-2">3구 (Three Cushion)</h4>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              당구의 꽃이라 불리는 종목으로, 흰 공 1개, 노란 공 1개, 빨간 공 1개 총 3개의 공으로 즐깁니다. 자신의 수구가 목적구 2개를 모두 맞히기 전에 <strong>반드시 쿠션(당구대 벽면)을 3회 이상</strong> 접촉해야 1점으로 인정됩니다. 난이도가 매우 높으며, 파이브 앤 하프 시스템 등 다양한 공식을 외우고 계산해야 하는 두뇌 게임입니다.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xl font-bold text-white mb-2">포켓볼: 에이트볼 (8-Ball)</h4>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              점수제가 아닌 목표 공을 포켓에 넣는 방식의 게임입니다. 1번부터 7번까지의 솔리드 공, 9번부터 15번까지의 스트라이프 공, 그리고 마지막으로 넣어야 하는 8번 공으로 구성됩니다. 각 플레이어는 자신의 목적구 그룹(솔리드 혹은 스트라이프)을 모두 포켓에 넣은 다음, <strong>마지막으로 검은색 8번 공을 넣으면 게임에서 승리</strong>합니다. 브레이크 샷의 파괴력과 섬세한 치밀함이 동시에 요구됩니다.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-black/40 p-8 rounded-2xl border border-white/5 relative">
        <h3 className="text-2xl font-bold text-yellow-400 flex items-center gap-3 mb-6">
          <Zap className="w-7 h-7" /> 역학적 원리: 두께와 당점 (Spin)
        </h3>
        <div className="space-y-6 text-sm text-[var(--text-secondary)] leading-loose">
          <p>
            당구공이 부딪히는 각도와 굴러가는 원리는 물리학적 충돌의 보존 법칙에 기반합니다. 특히 <strong>당점(회전, Spin)</strong>은 당구 게임에서 마법 같은 궤적을 만들어내는 핵심 요소입니다. 
          </p>
          
          <div className="grid md:grid-cols-2 gap-8 pt-4">
             <div>
                <h5 className="font-bold text-white mb-2 text-base">회전의 종류 (English System)</h5>
                <ul className="space-y-4">
                  <li className="flex gap-3">
                    <span className="text-[12px] font-mono bg-white/10 px-2 py-1 rounded w-fit h-fit mt-1">상단 회전(오시)</span>
                    <span>공의 윗부분을 타격합니다. 공이 목표 공을 맞추고 난 뒤에도 전진하려는 관성을 가지게 되어 계속해서 앞으로 나아갑니다 (밀어치기).</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="text-[12px] font-mono bg-white/10 px-2 py-1 rounded w-fit h-fit mt-1">하단 회전(시끼)</span>
                    <span>공의 아랫부분을 강하게 타격합니다. 역회전이 걸려 충돌 후 뒤로 되돌아오게 됩니다 (끌어치기). 엄청난 마찰력과 파워가 요구됩니다.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="text-[12px] font-mono bg-white/10 px-2 py-1 rounded w-fit h-fit mt-1">좌우 회전(제각)</span>
                    <span>공의 좌측 혹은 우측을 타격합니다. 쿠션에 닿았을 때 반사각을 인위적으로 더 꺾거나 늦출 수 있습니다. 이를 '잉글리시'를 먹인다고 표현합니다.</span>
                  </li>
                </ul>
             </div>
             <div>
                <h5 className="font-bold text-white mb-2 text-base">분리각 이론 (Separation Angle)</h5>
                <p className="mb-4">
                  회전이 없는 정중앙(무회전 중심타)을 타격하여 첫 번째 적구를 맞혔을 때, 수구와 적구가 튕겨져 나가는 사이의 각도를 분리각이라고 합니다. 힘의 배분과 공통 접선의 원리에 의해 보통 두 방향은 <strong>90도(수직)</strong>를 이룹니다.
                </p>
                <p>
                  이 90도 분리각 공식은 가장 기본이 되며, 여기서 어느 쪽으로 두께를 더 많이 가져가느냐에 따라 수구가 튕겨나가는 예각과 둔각을 조절할 수 있습니다. 당구 시뮬레이션에서는 이 물리적 충돌계수와 표면 마찰력이 정밀하게 계산되어 움직입니다.
                </p>
             </div>
          </div>
        </div>
      </section>

      <section className="bg-black/40 p-8 rounded-2xl border border-white/5 relative">
        <h3 className="text-2xl font-bold text-emerald-400 flex items-center gap-3 mb-6">
          <Compass className="w-7 h-7" /> 쓰리쿠션 다이아몬드 시스템 특강
        </h3>
        
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
          국제 규격 대대의 가장자리 나무 프레임에는 일정한 간격으로 하얀 점들이 찍혀있습니다. 이를 다이아몬드라고 부르며, 이 점들의 숫자를 계산하여 보이지 않는 궤적을 예측하는 것을 시스템이라고 부릅니다.
        </p>
        
        <div className="bg-[#2a1a0d]/40 p-6 rounded-xl border border-orange-500/20 mb-6">
          <h5 className="text-lg font-bold text-orange-400 mb-2">기본 공식: 파이브 앤 하프 시스템 (Five and Half)</h5>
          <p className="text-[var(--text-secondary)] text-sm leading-relaxed mb-4">
            가장 기본적이고 많이 쓰이는 쓰리쿠션 뱅크샷 공식입니다.<br/>
            수식: <strong className="text-white text-base bg-black/50 px-2 py-1 rounded ml-2">수구의 출발 위치 - 제3쿠션 도착 위치 = 제1쿠션 목표 위치</strong>
          </p>
          <ul className="text-sm text-[var(--text-secondary)] space-y-2 list-disc pl-5">
            <li><strong>수구 위치 50:</strong> 코너의 출발점을 보통 50으로 잡습니다.</li>
            <li><strong>제3쿠션 목표 30:</strong> 공이 굴러와야 하는 쿠션의 위치가 중간지점 30이라고 가정합시다.</li>
            <li><strong>제1쿠션 타겟 20:</strong> 공식에 의하면 50 - 30 = 20입니다. 즉 회전을 주고 20 위치를 향해 입사시키면 공은 마법처럼 목표에 도달합니다!</li>
          </ul>
        </div>

        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          이 시스템은 중력, 당구다이의 온도, 초크의 마찰력, 큐의 스핀량(특히 2팁이나 3팁 회전여부)에 따라 약간씩 오차가 발생합니다. 훈련과 감각의 조화가 완벽해질 때 비로소 우리는 당구의 묘미를 느낄 수 있게 됩니다.
        </p>
      </section>

      <section className="bg-black/40 p-8 rounded-2xl border border-white/5 relative">
        <h3 className="text-2xl font-bold text-purple-400 flex items-center gap-3 mb-6">
          <Target className="w-7 h-7" /> AI 당구 시뮬레이션의 가치
        </h3>
        
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
          CueMaster AI는 정교한 2D 물리 엔진을 기반으로 설계되었습니다. 단순한 미니 게임을 넘어, 실제 당구에서 발생할 수 있는 마찰력, 충돌 계수, 쿠션의 반발력 등을 수식으로 계산하여 실시간으로 렌더링합니다. 
        </p>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white/5 p-5 rounded-xl">
             <h4 className="text-white font-bold mb-2">실시간 궤적 예측 알고리즘</h4>
             <p className="text-[13px] text-[var(--text-secondary)]">
               사용자가 큐대의 각도와 파워, 회전(당점)을 조절하면, 시스템은 수백 번의 Ray-casting(광선 추적) 기법을 활용하여 충돌 예상 지점과 분리각을 밀리초 단위로 계산합니다. 이를 통해 시각적인 가이드라인을 제공하여, 초보자도 쉽게 분리각의 원리를 눈으로 확인할 수 있습니다.
             </p>
          </div>
          <div className="bg-white/5 p-5 rounded-xl">
             <h4 className="text-white font-bold mb-2">AI와의 인터랙티브 매치</h4>
             <p className="text-[13px] text-[var(--text-secondary)]">
               내장된 AI 플레이어는 테이블 위의 모든 공의 좌표를 스캔하고, 가장 득점 확률이 높은 경로(Pathfinding)를 탐색합니다. 난이도에 따라 AI의 정밀도와 창의적인 쿠션 활용 능력이 달라지며, 이는 플레이어에게 훌륭한 스파링 파트너이자 교보재 역할을 합니다.
             </p>
          </div>
        </div>
      </section>

    </div>
  );
};

export default TheorySection;
