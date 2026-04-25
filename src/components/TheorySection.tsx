import React from 'react';
import { BookOpen, Target, Zap, Info } from 'lucide-react';
import { motion } from 'motion/react';

const TheorySection: React.FC = () => {
  const lessons = [
    {
      title: "기본 각도 (Basic Angles)",
      desc: "입사각과 반사각은 동일합니다. 쿠션을 활용할 때 가장 중요한 원리입니다.",
      icon: <Target className="w-5 h-5 text-blue-400" />,
      color: "from-blue-500/20 to-transparent"
    },
    {
      title: "당점의 원리 (Side/English)",
      desc: "공의 옆면을 치면 쿠션 반사 시 각도가 변합니다. 이를 '잉글리시'라고 부릅니다.",
      icon: <Zap className="w-5 h-5 text-yellow-400" />,
      color: "from-yellow-500/20 to-transparent"
    },
    {
      title: "분리각 (Separation Angle)",
      desc: "두 공이 충돌할 때 굴러가는 방향은 충돌 지점의 접선 방향에 수직입니다.",
      icon: <Info className="w-5 h-5 text-green-400" />,
      color: "from-green-500/20 to-transparent"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl mx-auto p-6">
      {lessons.map((lesson, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
          className="panel p-6 hover:border-[var(--accent-neon)]/50 transition-all group cursor-help"
        >
          <div className="mb-4 p-3 bg-black/40 rounded-xl w-fit group-hover:scale-110 transition-transform text-[var(--accent-neon)]">
            {lesson.icon}
          </div>
          <h4 className="text-lg font-bold mb-2 text-white">{lesson.title}</h4>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {lesson.desc}
          </p>
        </motion.div>
      ))}
    </div>
  );
};


export default TheorySection;
