import React from 'react';
import { BookOpen, ArrowRight } from 'lucide-react';

export interface GuideCard {
  slug: string;
  title: string;
  category: string;
  description: string;
  readTime: string;
}

/**
 * 정적 가이드 페이지(/guide/{slug}/) 목록.
 * 실제 HTML은 public/guide/ 아래에 정적으로 생성되며, 이 컴포넌트는 메인 화면에서
 * 가이드로 직접 이동할 수 있는 <a href="/guide/..."> 카드 링크를 제공합니다.
 */
export const GUIDES: GuideCard[] = [
  {
    slug: 'three-cushion-rules',
    title: '3구(쓰리쿠션) 정식 규칙과 득점 원리',
    category: '규칙·종목',
    description: '쿠션 3회 조건, 유효한 득점 경로, 파울과 이닝 운영, 대표 득점 패턴까지 정리했습니다.',
    readTime: '약 9분',
  },
  {
    slug: 'four-ball-rules',
    title: '4구(캐롬) 규칙과 세리(모아치기) 공략',
    category: '규칙·종목',
    description: '공의 역할, 득점과 파울 규정, 세리 포지션과 힘 조절, 초보자 실수를 다룹니다.',
    readTime: '약 9분',
  },
  {
    slug: 'eight-ball-rules',
    title: '포켓볼(에이트볼) 규칙과 브레이크·포지션',
    category: '규칙·종목',
    description: '그룹 결정, 8번 공 승리 조건과 반칙, 브레이크 정석, 클리어 아웃 설계를 설명합니다.',
    readTime: '약 9분',
  },
  {
    slug: 'five-and-half-system',
    title: '파이브 앤 하프 시스템 계산법과 실전 예시',
    category: '쓰리쿠션 시스템',
    description: '수구수 − 제3쿠션수 = 제1쿠션수 공식과 세 눈금 읽기, 보정 원리, 실전 예시.',
    readTime: '약 10분',
  },
  {
    slug: 'plus-two-system',
    title: '플러스 투(Plus 2) 시스템 원리와 응용',
    category: '쓰리쿠션 시스템',
    description: '단-장-장 경로의 덧셈 공식, 눈금 읽기, 파이브 앤 하프와의 차이와 활용법.',
    readTime: '약 10분',
  },
  {
    slug: 'no-english-30-system',
    title: '노잉글리시 30 시스템과 기준선',
    category: '쓰리쿠션 시스템',
    description: '좌우 회전 없이 장쿠션 30 기준선과 대칭점으로 경로를 만드는 방법을 정리했습니다.',
    readTime: '약 9분',
  },
  {
    slug: 'collision-physics-90-degree',
    title: '당구공 충돌 물리학과 90도 분리각 법칙',
    category: '물리·당점',
    description: '탄성 충돌, 90도 분리각, 두께(1/2·1/4·1/8)별 각도와 밀어치기·끌어치기의 궤적.',
    readTime: '약 9분',
  },
  {
    slug: 'spin-and-tip-understanding',
    title: '당점(상단·하단·좌우 회전)과 팁 수 이해하기',
    category: '물리·당점',
    description: '상단·하단·좌우 당점의 효과, 1팁·2팁·3팁의 기준과 실전 활용, 흔한 오해.',
    readTime: '약 9분',
  },
  {
    slug: 'avoid-kiss-and-thickness',
    title: '키스(쫑) 방지와 제1적구 두께 조절법',
    category: '실전 기술',
    description: '1/2·1/3·1/4·1/8 두께별 분리각과 키스를 피하는 네 가지 전략을 설명합니다.',
    readTime: '약 9분',
  },
  {
    slug: 'bank-shot-angles',
    title: '빈쿠션(뱅크샷) 각도 계산과 쿠션 반발력',
    category: '실전 기술',
    description: '입사각·반사각 원리, 다이아몬드 계산, 쿠션 반발력과 회전의 영향, 보정 방법.',
    readTime: '약 9분',
  },
  {
    slug: 'stroke-bridge-cue-basics',
    title: '스트로크·브리지·큐 관리 기본기',
    category: '기본기',
    description: '그립·브리지·자세·팔로스루 리듬과 큐·팁·초크 관리, 흔한 스트로크 문제를 정리했습니다.',
    readTime: '약 9분',
  },
  {
    slug: 'billiards-terms-and-fouls',
    title: '당구 용어 사전 및 초보자 실수·파울 정리',
    category: '기본기',
    description: '표준 당구 용어와 일본식 용어 대조, 초보자가 자주 하는 파울과 상황별 처리법.',
    readTime: '약 9분',
  },
];

interface GuideLinksSectionProps {
  /** 카드 수 제한 (기본 12편 전체) */
  limit?: number;
  className?: string;
}

export const GuideLinksSection: React.FC<GuideLinksSectionProps> = ({ limit, className = '' }) => {
  const guides = typeof limit === 'number' ? GUIDES.slice(0, limit) : GUIDES;

  return (
    <section
      id="billiards-guides"
      aria-labelledby="billiards-guides-title"
      className={`w-full max-w-6xl mx-auto px-3 md:px-8 py-8 select-text ${className}`}
    >
      <div className="bg-[#161a1f] border border-white/10 rounded-2xl p-6 md:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[var(--accent-neon)] mb-2">
              <BookOpen className="w-3.5 h-3.5" />
              <span>당구 이론 · 실전 가이드</span>
            </div>
            <h2 id="billiards-guides-title" className="text-xl md:text-2xl font-bold text-white">
              주제별로 골라 읽는 당구 가이드 12편
            </h2>
            <p className="text-xs md:text-sm text-[var(--text-secondary)] mt-2 leading-relaxed break-keep max-w-2xl">
              3구·4구·포켓볼 규칙부터 파이브 앤 하프·플러스 투·노잉글리시 30 시스템, 90도 분리각과 당점,
              키스 방지와 빈쿠션까지 — 각 주제를 독립된 페이지로 자세히 정리했습니다.
            </p>
          </div>
          <a
            href="/guide/"
            className="self-start md:self-auto shrink-0 px-4 py-2.5 bg-[var(--accent-neon)] text-black rounded-xl text-xs font-extrabold flex items-center gap-2 hover:bg-white transition-all"
          >
            <span>당구 가이드 허브 보기</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {guides.map((guide) => (
            <li key={guide.slug}>
              <a
                href={`/guide/${guide.slug}/`}
                className="group flex flex-col h-full gap-1.5 p-4 rounded-xl bg-black/30 border border-white/10 hover:border-[var(--accent-neon)]/60 hover:bg-white/[0.04] transition-all"
              >
                <span className="text-[11px] font-bold text-[var(--accent-neon)] tracking-wide">
                  {guide.category} · {guide.readTime}
                </span>
                <span className="text-sm font-bold text-white leading-snug group-hover:text-[var(--accent-neon)] transition-colors break-keep">
                  {guide.title}
                </span>
                <span className="text-xs text-[var(--text-secondary)] leading-relaxed break-keep">
                  {guide.description}
                </span>
                <span className="mt-auto pt-1 text-[11px] font-bold text-[var(--accent-neon)]">
                  가이드 읽기 →
                </span>
              </a>
            </li>
          ))}
        </ul>

        <p className="text-[11px] text-white/50 mt-5 leading-relaxed break-keep">
          모든 가이드는 정적 HTML 페이지로 제공되며, <a href="/guide/" className="text-[var(--accent-neon)] hover:underline">/guide/</a>에서
          전체 목록을 볼 수 있습니다. <a href="/about/" className="text-[var(--accent-neon)] hover:underline">서비스 소개</a> ·
          <a href="/contact/" className="text-[var(--accent-neon)] hover:underline">문의하기</a> ·
          <a href="/terms/" className="text-[var(--accent-neon)] hover:underline">이용약관</a> ·
          <a href="/privacy/" className="text-[var(--accent-neon)] hover:underline">개인정보처리방침</a>
        </p>
      </div>
    </section>
  );
};

export default GuideLinksSection;
