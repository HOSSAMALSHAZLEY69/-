import React from 'react';
import {Code2, FileText, Image as ImageIcon, Music, Video} from 'lucide-react';
import type {PromptType} from '../types/prompt';

interface PromptTypeIconProps {
  type: PromptType;
  className?: string;
}

export const PromptTypeIcon: React.FC<PromptTypeIconProps> = ({type, className = 'w-4 h-4'}) => {
  switch (type) {
    case 'image':
      return <ImageIcon className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'app':
      return <Code2 className={className} />;
    case 'text':
      return <FileText className={className} />;
    case 'audio':
      return <Music className={className} />;
  }
};
