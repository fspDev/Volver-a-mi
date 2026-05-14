import { 
  Flower, 
  Sprout, 
  Bird, 
  Cat, 
  Dog, 
  Rabbit, 
  Fish, 
  Leaf,
  Footprints,
  Bug,
  Shell
} from 'lucide-react';

export const NatureAvatar = ({ seed, className = "" }: { seed?: string, className?: string }) => {
  const iconProps = { className: "w-1/2 h-1/2 text-earth/60" };
  
  const getIcon = () => {
    const s = seed?.toLowerCase() || 'leaf';
    switch (s) {
      case 'flower': return <Flower {...iconProps} />;
      case 'rose': return <Flower {...iconProps} />;
      case 'lotus': return <Flower {...iconProps} />;
      case 'sunflower': return <Flower {...iconProps} />;
      case 'lily': return <Flower {...iconProps} />;
      case 'sprout': return <Sprout {...iconProps} />;
      case 'leaf': return <Leaf {...iconProps} />;
      case 'bird': return <Bird {...iconProps} />;
      case 'cat': return <Cat {...iconProps} />;
      case 'dog': return <Dog {...iconProps} />;
      case 'fox': return <Dog {...iconProps} />;
      case 'rabbit': return <Rabbit {...iconProps} />;
      case 'fish': return <Fish {...iconProps} />;
      case 'shell': return <Shell {...iconProps} />;
      case 'butterfly': return <Bug {...iconProps} />;
      case 'bug': return <Bug {...iconProps} />;
      case 'feather': return <Footprints {...iconProps} />;
      default: return <Leaf {...iconProps} />;
    }
  };

  return (
    <div className={`flex items-center justify-center bg-sand rounded-full ${className}`}>
      {getIcon()}
    </div>
  );
};
