import React, { useState } from 'react';
import { 
  BookOpen, 
  Target, 
  Zap, 
  Compass, 
  HelpCircle, 
  CheckCircle2, 
  Award, 
  Layers, 
  Maximize2,
  Table,
  ChevronDown,
  Sparkles
} from 'lucide-react';

export default function TheorySection() {
  const [activeTab, setActiveTab] = useState<'systems' | 'rules' | 'physics' | 'terms' | 'faq'>('systems');

  return (
    <article id="theory-guide" className="w-full max-w-6xl mx-auto px-4 md:px-8 py-8 flex flex-col gap-10 bg-[#161a1f]/90 rounded-2xl shadow-2xl border border-white/10 text-[var(--text-secondary)]">
      {/* Article Header */}
      <header className="text-center space-y-4 pt-4 border-b border-white/10 pb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-neon)]/10 text-[var(--accent-neon)] text-xs font-mono tracking-widest uppercase border border-[var(--accent-neon)]/20">
          <Sparkles className="w-3.5 h-3.5" /> Comprehensive Billiards Master Guide
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">
          당구 이론 & 쓰리쿠션 시스템 종합 가이드
        </h1>
        <p className="text-sm md:text-base text-[var(--text-secondary)] max-w-3xl mx-auto leading-relaxed">
          초보자부터 300점 고수까지 누구나 익혀야 할 정통 당구 물리학, 3구·4구·포켓볼 공식 규칙, 
          파이브 앤 하프 등 핵심 다이아몬드 시스템 공식을 일목요연하게 정리한 대한민국 표준 당구 교육 교재입니다.
        </p>
        <p className="text-sm">
          <a href="/guide/" className="text-[var(--accent-neon)] font-bold underline underline-offset-4 hover:text-white">
            주제별 당구 가이드 12편 보기 →
          </a>
        </p>

        {/* Tab Navigation */}
        <nav className="flex flex-wrap justify-center gap-2 pt-4" aria-label="이론 가이드 탭">
          <TabButton 
            active={activeTab === 'systems'} 
            onClick={() => setActiveTab('systems')} 
            icon={<Compass className="w-4 h-4" />}
            label="쓰리쿠션 핵심 시스템" 
          />
          <TabButton 
            active={activeTab === 'physics'} 
            onClick={() => setActiveTab('physics')} 
            icon={<Zap className="w-4 h-4" />}
            label="충돌 물리학 & 당점" 
          />
          <TabButton 
            active={activeTab === 'rules'} 
            onClick={() => setActiveTab('rules')} 
            icon={<BookOpen className="w-4 h-4" />}
            label="경기 종목별 정식 규칙" 
          />
          <TabButton 
            active={activeTab === 'terms'} 
            onClick={() => setActiveTab('terms')} 
            icon={<Table className="w-4 h-4" />}
            label="당구 용어 표준화 사전" 
          />
          <TabButton 
            active={activeTab === 'faq'} 
            onClick={() => setActiveTab('faq')} 
            icon={<HelpCircle className="w-4 h-4" />}
            label="자주 묻는 질문 (FAQ)" 
          />
        </nav>
      </header>

      {/* TAB 1: Systems */}
      {activeTab === 'systems' && (
        <div className="space-y-10">
          <section className="bg-black/35 p-6 md:p-8 rounded-2xl border border-white/10 space-y-6">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <Compass className="w-7 h-7 text-emerald-400" />
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-white">01. 파이브 앤 하프 시스템 (Five & Half System)</h2>
                <p className="text-xs text-[var(--text-secondary)]">쓰리쿠션 경기에서 전 세계 선수들이 가장 기본으로 활용하는 불변의 공식</p>
              </div>
            </div>

            <div className="bg-[#1a231f] p-5 rounded-xl border border-emerald-500/30 text-white space-y-3">
              <div className="text-sm font-bold text-emerald-400 uppercase tracking-wider">기본 계산 공식</div>
              <div className="text-xl md:text-2xl font-black font-mono bg-black/60 p-4 rounded-lg border border-white/10 text-center text-emerald-300">
                수구수 (Cue Ball) − 제3쿠션수 (3rd Cushion) = 제1쿠션수 (1st Cushion)
              </div>
              <p className="text-xs md:text-sm text-[var(--text-secondary)] leading-relaxed">
                * 표준 조건: 2시 반 또는 3팁 상당의 정상 회전(회전력 70%), 부드럽고 일정한 속도의 굴리기(스트로크 세기 3~4) 기준.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-black/40 p-4 rounded-xl border border-white/5 space-y-2">
                <h3 className="font-bold text-white text-base">수구 포인트 수치</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  장쿠션 하단 코너를 <strong>50</strong>으로 설정합니다. 코너에서 반대쪽으로 한 칸 이동할 때마다 <strong>15, 20, 25, 30, 35, 40, 45, 50</strong>으로 진행하며, 단쿠션으로 올라가면 <strong>60, 70, 80, 90</strong>으로 증가합니다.
                </p>
              </div>
              <div className="bg-black/40 p-4 rounded-xl border border-white/5 space-y-2">
                <h3 className="font-bold text-white text-base">제1쿠션 포인트 수치</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  수구가 처음 맞는 상단 장쿠션은 코너를 0으로 시작하여 <strong>10, 20, 30, 40, 50</strong>까지 1포인트당 10씩 배정됩니다. 수구와 3쿠션의 차이만큼을 1쿠션 포인트로 겨냥합니다.
                </p>
              </div>
              <div className="bg-black/40 p-4 rounded-xl border border-white/5 space-y-2">
                <h3 className="font-bold text-white text-base">제3쿠션 도착 수치</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  반대편 단쿠션에 도착하는 지점으로, 상단 코너부터 <strong>10, 20, 30, 40(중앙), 50</strong>으로 표기됩니다. 목적구가 놓여있는 3쿠션 레일 지점을 먼저 읽는 것이 계산의 첫 단계입니다.
                </p>
              </div>
            </div>

            <div className="bg-white/5 p-5 rounded-xl space-y-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" /> 실전 예시 연습
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                내 수구가 <strong>50 포인트</strong>(하단 코너 근처)에 있고, 제2목적구를 맞히기 위한 제3쿠션 도착 지점이 <strong>30 포인트</strong>인 경우:
                <br />
                <span className="font-mono text-emerald-400 font-bold">50 (수구) − 30 (3쿠션) = 20 (1쿠션)</span>
                <br />
                따라서 3팁 회전을 준 상태로 상단 <strong>20 포인트 프레임</strong>을 향해 일정한 속도로 스트로크하면 공은 30 포인트를 통과하여 정확히 득점에 성공합니다.
              </p>
            </div>
          </section>

          <section className="bg-black/35 p-6 md:p-8 rounded-2xl border border-white/10 space-y-6">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <Compass className="w-7 h-7 text-yellow-400" />
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-white">02. 플러스 투 시스템 (Plus Two System)</h2>
                <p className="text-xs text-[var(--text-secondary)]">단쿠션에서 출발하여 단쿠션으로 돌아오는 짧은 각 공략의 정석</p>
              </div>
            </div>

            <div className="bg-[#241e17] p-5 rounded-xl border border-yellow-500/30 text-white space-y-3">
              <div className="text-sm font-bold text-yellow-400 uppercase tracking-wider">공식 구조</div>
              <div className="text-xl md:text-2xl font-black font-mono bg-black/60 p-4 rounded-lg border border-white/10 text-center text-yellow-300">
                수구 출발수 + 제1쿠션수 = 제3쿠션 도착수
              </div>
              <p className="text-xs md:text-sm text-[var(--text-secondary)] leading-relaxed">
                파이브앤하프가 뺄셈 공식이라면, 단쿠션에서 장쿠션을 먼저 맞히는 '플러스 시스템'은 덧셈 공식을 취합니다. 2시 방향 2팁 회전으로 부드럽게 굴려줍니다.
              </p>
            </div>
          </section>

          <section className="bg-black/35 p-6 md:p-8 rounded-2xl border border-white/10 space-y-6">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <Compass className="w-7 h-7 text-cyan-400" />
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-white">03. 노잉글리시 30 시스템 (No-English 30 System)</h2>
                <p className="text-xs text-[var(--text-secondary)]">회전을 배제하고 입사각과 반사각의 물리적 대칭성만으로 득점하는 무회전 공식</p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              무회전 상태에서 수구를 장쿠션 30 지점을 향해 보내면, 공은 반대편 코너(0 지점)를 돌아 수구 출발 위치의 대칭점으로 되돌아옵니다. 
              테이블 천의 미끄러짐이나 스핀 오차에 구애받지 않고 가장 순수한 <strong>기하학적 반사</strong>를 활용할 수 있어 많은 프로 선수들이 안전한 뱅크샷 득점에 애용합니다.
            </p>
          </section>
        </div>
      )}

      {/* TAB 2: Physics & Spin */}
      {activeTab === 'physics' && (
        <div className="space-y-10">
          <section className="bg-black/35 p-6 md:p-8 rounded-2xl border border-white/10 space-y-6">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <Zap className="w-7 h-7 text-[var(--accent-neon)]" />
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-white">01. 90도 분리각 법칙과 탄성 충돌</h2>
                <p className="text-xs text-[var(--text-secondary)]">두 당구공이 정면이 아닌 각도로 충돌할 때 발생하는 물리 법칙</p>
              </div>
            </div>

            <p className="text-sm leading-relaxed">
              당구공은 경화 페놀 수지(Phenolic Resin)로 제작되어 반발 계수가 0.9 이상인 거의 완전 탄성체에 가깝습니다.
              무회전 상태의 수구가 정지해 있는 제1적구를 비스듬히 맞히면, <strong>두 공이 분리되어 나아가는 방향 사이의 각도는 정확히 90°(직각)</strong>를 형성합니다.
            </p>

            <div className="grid md:grid-cols-4 gap-4 pt-2">
              <div className="bg-white/5 p-4 rounded-xl text-center space-y-2">
                <span className="text-xs text-white/50 uppercase font-mono">1/2 두께</span>
                <div className="text-2xl font-bold text-[var(--accent-neon)]">적구 30°</div>
                <p className="text-xs text-[var(--text-secondary)]">제1적구는 원래 진행선에서 30°, 수구는 그 직각인 60° 방향으로 분리됩니다</p>
              </div>
              <div className="bg-white/5 p-4 rounded-xl text-center space-y-2">
                <span className="text-xs text-white/50 uppercase font-mono">1/3 두께</span>
                <div className="text-2xl font-bold text-white">적구 약 42°</div>
                <p className="text-xs text-[var(--text-secondary)]">적구는 약 42°, 수구는 약 48° 방향으로 갈라집니다</p>
              </div>
              <div className="bg-white/5 p-4 rounded-xl text-center space-y-2">
                <span className="text-xs text-white/50 uppercase font-mono">1/4 두께</span>
                <div className="text-2xl font-bold text-white">적구 약 49°</div>
                <p className="text-xs text-[var(--text-secondary)]">적구는 약 49°로 크게 날아가고, 수구는 약 41°로 덜 꺾입니다</p>
              </div>
              <div className="bg-white/5 p-4 rounded-xl text-center space-y-2">
                <span className="text-xs text-white/50 uppercase font-mono">3/4 두께</span>
                <div className="text-2xl font-bold text-white">적구 약 14°</div>
                <p className="text-xs text-[var(--text-secondary)]">에너지가 대부분 적구로 넘어가 적구는 거의 직진하고, 수구는 약 76°로 꺾입니다</p>
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              * 위 각도는 같은 질량의 공이 무회전·무마찰로 충돌한다고 가정한 이상적 기하값입니다. 각 칸에서 적구 방향과 수구 방향을 더하면 90°가 되며, 실제 당구대에서는 수구의 전진 구름과 공 표면 마찰(스로우), 세기에 따라 몇 도씩 달라집니다.
            </p>
          </section>

          <section className="bg-black/35 p-6 md:p-8 rounded-2xl border border-white/10 space-y-6">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <Target className="w-7 h-7 text-orange-400" />
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-white">02. 당점(Spin)과 스트로크 역학</h2>
                <p className="text-xs text-[var(--text-secondary)]">공의 타격 지점에 따라 발생하는 전진력과 역회전력</p>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-white/5 p-5 rounded-xl space-y-3">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-400"></span> 상단 당점 (밀어치기 / Follow)
                </h3>
                <p className="text-sm leading-relaxed">
                  공의 중심보다 윗부분을 타격하면 공에 전진 회전력이 부여됩니다. 적구와 충돌한 후에도 멈추지 않고 적구를 밀어내며 계속 앞으로 굴러가 둔각 궤적을 그리게 됩니다.
                </p>
              </div>

              <div className="bg-white/5 p-5 rounded-xl space-y-3">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-400"></span> 하단 당점 (끌어치기 / Draw)
                </h3>
                <p className="text-sm leading-relaxed">
                  공의 중심보다 아랫부분을 강하게 찌르듯 치면 역회전(Backspin)이 걸립니다. 적구와 충돌하는 순간 마찰에 의해 회전이 바닥을 박차고 뒤로 후진하거나 예각으로 날카롭게 꺾입니다.
                </p>
              </div>

              <div className="bg-white/5 p-5 rounded-xl space-y-3">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-blue-400"></span> 좌우 잉글리시 (Side Spin)
                </h3>
                <p className="text-sm leading-relaxed">
                  공의 좌우 측면을 타격하여 쿠션에 부딪힐 때 반사각을 강제로 확대하거나 축소합니다. 또한 쿠션 입사 시 스피드가 순간적으로 가속되는 효과를 냅니다.
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Rules */}
      {activeTab === 'rules' && (
        <div className="space-y-10">
          <section className="bg-black/35 p-6 md:p-8 rounded-2xl border border-white/10 space-y-6">
            <h2 className="text-xl md:text-2xl font-bold text-white border-b border-white/10 pb-4">
              대한민국 및 국제 표준 당구 경기 규정
            </h2>

            <div className="space-y-6">
              <article className="bg-white/5 p-6 rounded-xl space-y-3">
                <h3 className="text-lg font-bold text-emerald-400">1. 3구 경기 규정 (3-Cushion Carom)</h3>
                <ul className="list-disc pl-6 space-y-2 text-sm leading-relaxed">
                  <li><strong>공의 구성:</strong> 백색 공 1개, 황색 공 1개(두 플레이어의 수구), 적색 공 1개 총 3개.</li>
                  <li><strong>득점 요건:</strong> 수구로 제1적구와 제2적구를 맞히는 과정에서 당구대의 쿠션 레일에 <strong>최소 3회 이상</strong> 접촉해야 1점이 부여됩니다.</li>
                  <li><strong>유효 경로:</strong> 제1적구 타격 후 3쿠션을 거쳐 제2적구를 맞히거나, 먼저 3쿠션을 맞힌 뒤 두 적구를 연속 타격(뱅크샷)해도 모두 유효합니다.</li>
                  <li><strong>무효 및 파울:</strong> 공이 경기대 밖으로 튀어나가거나, 적구를 하나만 맞히고 다른 적구를 맞히지 못한 경우 득점 인정 없이 턴이 종료됩니다.</li>
                </ul>
              </article>

              <article className="bg-white/5 p-6 rounded-xl space-y-3">
                <h3 className="text-lg font-bold text-yellow-400">2. 4구 경기 규정 (4-Ball Carom)</h3>
                <ul className="list-disc pl-6 space-y-2 text-sm leading-relaxed">
                  <li><strong>공의 구성:</strong> 백색 공 1개, 황색 공 1개, 적색 공 2개 총 4개.</li>
                  <li><strong>득점 원칙:</strong> 플레이어의 수구로 <strong>빨간 공 2개를 모두 타격</strong>하면 1점을 획득합니다.</li>
                  <li><strong>패널티 파울:</strong> 상대방의 수구(흰 공이 수구일 때 노란 공)를 건드리거나, 빨간 공을 1개도 맞히지 못한 경우 득점 기회를 상실하며 벌점 1점이 차감될 수 있습니다.</li>
                  <li><strong>세리(Seri) 플레이:</strong> 두 빨간 공을 당구대 모서리에 모아두고 미세한 터치로 연속 득점하는 고난도 기술이 허용됩니다.</li>
                </ul>
              </article>

              <article className="bg-white/5 p-6 rounded-xl space-y-3">
                <h3 className="text-lg font-bold text-cyan-400">3. 포켓볼 에이트볼 규정 (8-Ball Pool)</h3>
                <ul className="list-disc pl-6 space-y-2 text-sm leading-relaxed">
                  <li><strong>공의 구성:</strong> 수구(흰색 무지공) 1개, 단색구(솔리드 1~7번), 줄무늬구(스트라이프 9~15번), 그리고 블랙 8번 공.</li>
                  <li><strong>그룹 지정:</strong> 초구 브레이크 후 처음 포켓에 들어간 공의 종류에 따라 각 선수의 목적구 그룹이 결정됩니다.</li>
                  <li><strong>승리 조건:</strong> 자신의 그룹 공 7개를 모두 포켓에 집어넣은 후, 마지막으로 <strong>8번 공을 지정된 포켓에 정상 입도</strong>시키면 승리합니다.</li>
                  <li><strong>즉시 패배:</strong> 자신의 목적구가 남아있는 상태에서 8번 공을 먼저 넣거나, 8번 공을 넣는 순간 흰 공(수구)이 함께 포켓에 빠지면 즉시 패배합니다.</li>
                </ul>
              </article>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Terms */}
      {activeTab === 'terms' && (
        <div className="space-y-6">
          <section className="bg-black/35 p-6 md:p-8 rounded-2xl border border-white/10 space-y-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-white">당구 용어 표준화 사전 (순화어 대조표)</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">대한당구연맹(KBF) 표준 용어 지침에 따른 올바른 용어 안내</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border border-white/10 rounded-xl overflow-hidden">
                <thead className="bg-white/10 text-white uppercase text-xs">
                  <tr>
                    <th className="p-3 border-b border-white/10">일본식 잔재 용어</th>
                    <th className="p-3 border-b border-white/10 text-[var(--accent-neon)]">표준 권장 용어</th>
                    <th className="p-3 border-b border-white/10">국제 공식 명칭</th>
                    <th className="p-3 border-b border-white/10">상세 설명</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <tr>
                    <td className="p-3 font-semibold text-red-300">오시 (押し)</td>
                    <td className="p-3 font-bold text-white">밀어치기</td>
                    <td className="p-3 font-mono text-xs">Follow Shot</td>
                    <td className="p-3 text-xs">공의 상단에 회전을 주어 충돌 후 전진 관성을 유지시키는 기술</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-red-300">시끼 / 싯끼 (引き)</td>
                    <td className="p-3 font-bold text-white">끌어치기</td>
                    <td className="p-3 font-mono text-xs">Draw Shot</td>
                    <td className="p-3 text-xs">공의 하단을 타격해 역회전으로 공을 뒤로 끌어오는 기술</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-red-300">히네리 (ひねり)</td>
                    <td className="p-3 font-bold text-white">회전 / 팁</td>
                    <td className="p-3 font-mono text-xs">English / Side Spin</td>
                    <td className="p-3 text-xs">공의 좌우에 회전력을 부여하는 당점 조작</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-red-300">가락 / 가라꾸 (空)</td>
                    <td className="p-3 font-bold text-white">빈쿠션치기 (뱅크샷)</td>
                    <td className="p-3 font-mono text-xs">Bank Shot</td>
                    <td className="p-3 text-xs">적구를 맞히기 전에 레일 쿠션을 먼저 타격하는 샷</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-red-300">우라 (裏)</td>
                    <td className="p-3 font-bold text-white">뒤돌려치기</td>
                    <td className="p-3 font-mono text-xs">Outside Round</td>
                    <td className="p-3 text-xs">적구의 바깥쪽 뒤편으로 크게 돌려 치는 형태의 샷</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-red-300">하코 / 하꼬마와시</td>
                    <td className="p-3 font-bold text-white">제각돌리기</td>
                    <td className="p-3 font-mono text-xs">Inside Round</td>
                    <td className="p-3 text-xs">단쿠션 또는 장쿠션의 자연 각을 이용해 안쪽으로 돌리는 형태</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-red-300">맛세이 (Massé)</td>
                    <td className="p-3 font-bold text-white">세워치기 / 찍어치기</td>
                    <td className="p-3 font-mono text-xs">Massé Shot</td>
                    <td className="p-3 text-xs">큐를 60°~90° 수직으로 세워 강한 회전과 마찰로 곡선을 만드는 샷</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: FAQ */}
      {activeTab === 'faq' && (
        <div className="space-y-6">
          <section className="bg-black/35 p-6 md:p-8 rounded-2xl border border-white/10 space-y-6">
            <h2 className="text-xl md:text-2xl font-bold text-white border-b border-white/10 pb-4">
              자주 묻는 질문 (FAQ)
            </h2>

            <div className="space-y-4">
              <FaqItem 
                q="CueMaster 시뮬레이터의 물리 엔진은 실제 당구대와 얼마나 유사한가요?"
                a="CueMaster는 2D 물리 엔진을 기반으로 탄성 충돌 보존 법칙, 레일 쿠션의 고무 탄성 계수, 바닥 나사지의 마찰 계수, 그리고 당점(Side Spin)에 의한 반사각 편차를 정밀하게 수식화했습니다. 완벽한 물리 연산을 통해 실제 당구장에서 일어나는 공의 궤적을 95% 이상 근접하게 재현합니다."
              />
              <FaqItem 
                q="파이브 앤 하프 시스템을 칠 때 계산대로 공이 가지 않는 이유는 무엇인가요?"
                a="시스템 오차는 대개 3가지 이유로 발생합니다. 첫째, 타격 세기가 너무 강하여 반발력이 급증한 경우(쿠션 반발로 솟구침), 둘째, 3팁 회전이 아닌 1~2팁 회전만 전달된 경우, 셋째, 큐를 팔로스루(밀어주기)하지 않고 끊어 쳐서 공의 구름 관성이 부족한 경우입니다. 일정한 속도로 부드럽게 굴리는 스트로크를 연습해보세요."
              />
              <FaqItem 
                q="당구 점수(핸디/수지) 100점에서 200점으로 올라가는 가장 빠른 방법은 무엇인가요?"
                a="당구 실력 향상의 지름길은 '모아치기(세리 포지션 플레이)'와 '분리각의 감각적 체득'입니다. 4구를 칠 때 단순히 맞히는 것에 만족하지 않고 두 적구를 가까운 쿠션 근처로 모으는 힘 조절을 연습하고, CueMaster 시뮬레이터에서 1/2 두께와 1/4 두께의 궤적 차이를 시각적으로 확인하며 연습하면 수지가 빠르게 상승합니다."
              />
              <FaqItem 
                q="포켓볼 브레이크 샷을 가장 효과적으로 치는 비결이 있나요?"
                a="브레이크 샷에서는 공의 정중앙 혹은 약간 하단 당점을 사용하여 선두 공(헤드 볼)을 100% 정면으로 강타해야 합니다. 그래야 수구의 운동 에너지가 삼각 팩 안의 15개 목적구로 온전히 분산되며, 수구는 테이블 중앙에 안정적으로 멈춰 다음 샷을 쉽게 이어갈 수 있습니다."
              />
            </div>
          </section>
        </div>
      )}
    </article>
  );
}

function TabButton({ 
  active, 
  onClick, 
  icon, 
  label 
}: { 
  active: boolean; 
  onClick: () => void; 
  icon: React.ReactNode; 
  label: string; 
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-xl text-xs md:text-sm font-bold flex items-center gap-2 transition-all ${
        active 
          ? 'bg-[var(--accent-neon)] text-black shadow-lg shadow-[var(--accent-neon)]/20' 
          : 'bg-white/5 text-[var(--text-secondary)] hover:text-white hover:bg-white/10'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="bg-white/5 rounded-xl border border-white/5 p-4 space-y-2">
      <button 
        onClick={() => setOpen(!open)}
        className="w-full text-left font-bold text-white text-sm md:text-base flex items-center justify-between gap-2"
      >
        <span className="flex items-center gap-2 text-emerald-400">
          <HelpCircle className="w-4 h-4 shrink-0" /> {q}
        </span>
        <ChevronDown className={`w-4 h-4 text-white/50 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <p className="text-xs md:text-sm text-[var(--text-secondary)] leading-relaxed pl-6 pt-1 border-t border-white/5">
          {a}
        </p>
      )}
    </div>
  );
}
