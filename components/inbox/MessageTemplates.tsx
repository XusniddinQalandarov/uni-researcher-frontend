// components/inbox/MessageTemplates.tsx
'use client';

import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

const TEMPLATES = [
  {
    label: 'Initial Greeting',
    text: "Hello! Thank you for reaching out. I'm here to help you find the best university program for your goals. Could you tell me a bit about your academic background and which countries you're interested in studying in?",
  },
  {
    label: 'Request Documents',
    text: "To help match you with the right programs, could you please share your latest academic transcript, English test score (IELTS/TOEFL), and a brief description of your intended field of study?",
  },
  {
    label: 'Offer Congratulations',
    text: "Congratulations on your acceptance! This is a fantastic achievement. I'm here to help you with the next steps — visa applications, accommodation, and pre-departure preparations. What questions do you have?",
  },
  {
    label: 'Follow-up',
    text: "Just following up on our previous conversation. Have you had a chance to review the university options I shared? I'm happy to answer any questions or explore additional options.",
  },
  {
    label: 'Visa Guidance',
    text: "For your visa application, you'll need the following documents: acceptance letter from the university, proof of funds, valid passport, and completed visa application form. The processing time is typically 4-8 weeks. Would you like help preparing the document checklist?",
  },
  {
    label: 'Deadline Reminder',
    text: "Just a reminder that the application deadline is approaching. Please make sure all required documents are ready. If you need help reviewing your application materials, I'm available to assist.",
  },
];

interface MessageTemplatesProps {
  onInsert: (text: string) => void;
  onClose: () => void;
}

export function MessageTemplates({ onInsert, onClose }: MessageTemplatesProps) {
  return (
    <div className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">Quick Templates</span>
        <Button variant="ghost" size="icon" className="h-5 w-5 text-neutral-500 dark:text-neutral-400" onClick={onClose}>
          <X className="h-3 w-3" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1 premium-scrollbar">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.label}
            onClick={() => { onInsert(tpl.text); onClose(); }}
            className="text-left rounded-lg border border-slate-200 dark:border-slate-600 px-2.5 py-2 text-[11px] font-medium text-foreground/80 dark:text-slate-300 hover:border-blue-400 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
          >
            {tpl.label}
          </button>
        ))}
      </div>
    </div>
  );
}
