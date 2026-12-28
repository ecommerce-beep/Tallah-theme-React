import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { PageBlocks } from '@salla.sa/twilight-theme-engine/home';
import type { BlockScope } from '@salla.sa/twilight-theme-engine/api/home';

interface BlockHookSlotProps {
  name: string;
  wrapper: string;
  className?: string;
  scope?: BlockScope;
}

export function BlockHookSlot({ name, wrapper, className, scope }: BlockHookSlotProps) {
  return (
    <div className={`s-blocks-wrapper ${wrapper}${className ? ` ${className}` : ''}`}>
      {scope && <PageBlocks hook={name} scope={scope} />}
      <HookSlot name={name} />
    </div>
  );
}
