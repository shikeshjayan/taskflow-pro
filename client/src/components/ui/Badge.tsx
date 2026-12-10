import { type HTMLAttributes } from 'react';

type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: Priority | 'Admin' | 'Member' | 'neutral';
  children: React.ReactNode;
}

const priorityStyles: Record<Priority, string> = {
  Low: 'bg-slate-100 text-slate-700 border border-slate-200',
  Medium: 'bg-blue-50 text-blue-700 border border-blue-200',
  High: 'bg-amber-50 text-amber-700 border border-amber-200',
  Urgent: 'bg-rose-50 text-rose-700 border border-rose-200',
};

const roleStyles: Record<'Admin' | 'Member', string> = {
  Admin: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  Member: 'bg-slate-50 text-slate-700 border border-slate-200',
};

export const Badge = ({ variant = 'neutral', children, className = '', ...props }: BadgeProps) => {
  const base = 'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border';

  let style = '';
  if (variant in priorityStyles) {
    style = priorityStyles[variant as Priority];
  } else if (variant in roleStyles) {
    style = roleStyles[variant as 'Admin' | 'Member'];
  } else {
    style = 'bg-slate-200 text-slate-600 border border-slate-300';
  }

  return (
    <span className={`${base} ${style} ${className}`} {...props}>
      {children}
    </span>
  );
};
