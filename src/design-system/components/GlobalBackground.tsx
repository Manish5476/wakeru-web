'use client';

import React, { useMemo, useSyncExternalStore, type CSSProperties } from 'react';
import Image from 'next/image';
import { useThemeStore } from '@/stores/theme.store';

const emptySubscribe = () => () => {};

export const BACKGROUND_IMAGE_MAP: Record<string, string> = {
  cover_1: 'https://i.pinimg.com/1200x/9e/f5/5f/9ef55f04aeae4fedfb720cc428659782.jpg',
  cover_2: 'https://i.pinimg.com/736x/da/d0/be/dad0be0a43fd47d48dc52b0a9b3adf3c.jpg',
  cover_3: 'https://i.pinimg.com/736x/64/ab/11/64ab1199a3ef6815b1cd1b7b58859f5a.jpg',
  cover_4: 'https://i.pinimg.com/736x/68/11/6b/68116be5b8fcd754b7f811625bd51223.jpg',
  cover_5: 'https://i.pinimg.com/1200x/45/13/c2/4513c2e7cf4cbbc2577d0eb6785e1fe9.jpg',
  cover_6: 'https://i.pinimg.com/1200x/2d/87/79/2d87790b9d4f16396c9bed95bf1343f8.jpg',
  cover_7: 'https://i.pinimg.com/736x/39/c8/06/39c8063590b212a1e8c27f35eb6b2c7f0.jpg',
  cover_8: 'https://i.pinimg.com/736x/01/d4/40/01d440614ae962bbe5b54da051dfc27d.jpg',
  cover_9: 'https://i.pinimg.com/1200x/a3/02/d4/a302d4d027b7e43c2635bea8d9680607.jpg',
  cover_10: 'https://i.pinimg.com/736x/12/7c/71/127c714a1c719f2680db43dd98e6748a.jpg',
  cover_11: 'https://i.pinimg.com/736x/ae/ac/d9/aeacd9027fce6b19afb3e9fe9bb097c3.jpg',
  cover_12: 'https://i.pinimg.com/736x/52/d3/54/52d35492cf45b6266e2c24fcdd5713db.jpg',
  cover_13: 'https://i.pinimg.com/1200x/88/29/54/8829546ef2f649a4c4beb9a0bab9382d.jpg',
  cover_14: 'https://i.pinimg.com/1200x/ae/1b/a7/ae1ba70eaaccbb87ecd9129aabc05e79.jpg',
  cover_15: 'https://i.pinimg.com/1200x/ab/bb/c6/abbbc619d00d81b41cea7b2f17ef73e2.jpg',
  cover_16: 'https://i.pinimg.com/736x/b3/47/5a/b3475ab7398470689b53ce400f97a1bd.jpg',
  cover_17: 'https://i.pinimg.com/1200x/f5/96/80/f596803dc858121168946e738f531f3f.jpg',
  cover_18: 'https://i.pinimg.com/1200x/61/4b/b1/614bb112b2b5baef1c5c4c6e6bfefb7c.jpg',
  cover_19: 'https://i.pinimg.com/1200x/f0/f2/4e/f0f24ec832d61ecdef06a1d77c10a2be.jpg',
  cover_20: 'https://i.pinimg.com/736x/35/c5/6f/35c56fd79802890c1f6cda755d473f44.jpg',
  cover_21: 'https://i.pinimg.com/1200x/5c/9a/bf/5c9abf8f69767e7e67c674a4e1826f02.jpg',
  cover_22: 'https://i.pinimg.com/1200x/90/b6/1a/90b61a2aab1a2d671d2c39119f979dd9.jpg',
  cover_23: 'https://i.pinimg.com/1200x/d1/49/fd/d149fd4f50afd64497f7035f94b3050e.jpg',
  cover_24: 'https://images.pexels.com/photos/38436258/pexels-photo-38436258.jpeg',
  cover_25: 'https://images.pexels.com/photos/27429860/pexels-photo-27429860.jpeg',
  cover_26: 'https://images.pexels.com/photos/10781049/pexels-photo-10781049.jpeg',
  cover_27: 'https://images.pexels.com/photos/5887039/pexels-photo-5887039.jpeg',
  cover_28: 'https://images.pexels.com/photos/34939151/pexels-photo-34939151.jpeg',
  cover_29: 'https://images.pexels.com/photos/38247462/pexels-photo-38247462.jpeg',
  cover_80: 'https://images.pexels.com/photos/2832081/pexels-photo-2832081.jpeg?auto=compress&cs=tinysrgb&w=1200',
};

export const BACKGROUND_VIDEO_MAP: Record<string, string> = {
  video_1: 'https://videos.pexels.com/video-files/853879/853879-hd_1920_1080_25fps.mp4',
  video_2: 'https://videos.pexels.com/video-files/3209828/3209828-hd_1920_1080_25fps.mp4',
  video_3: 'https://videos.pexels.com/video-files/3831349/3831349-hd_1920_1080_25fps.mp4',
  video_4: 'https://videos.pexels.com/video-files/853879/853879-hd_1920_1080_25fps.mp4',
  video_5: 'https://videos.pexels.com/video-files/3209828/3209828-hd_1920_1080_25fps.mp4',
};

interface GlobalBackgroundProps {
  children?: React.ReactNode;
  intensity?: 'subtle' | 'medium' | 'strong';
  disableWallpaper?: boolean;
  className?: string;
}

export function GlobalBackground({
  children,
  intensity = 'subtle',
  disableWallpaper = false,
  className = '',
}: GlobalBackgroundProps) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const backgroundType = useThemeStore((s) => s.backgroundType);
  const customBackgroundColor = useThemeStore((s) => s.backgroundColor);
  const backgroundImage = useThemeStore((s) => s.backgroundImage);
  const backgroundVideo = useThemeStore((s) => s.backgroundVideo);
  const backgroundBlur = useThemeStore((s) => s.backgroundBlur);
  const backgroundImagePosition = useThemeStore((s) => s.backgroundImagePosition);

  const activeBackgroundType = isHydrated ? backgroundType : 'default';

  const resolvedImageUri = useMemo(() => {
    if (
      !isHydrated ||
      disableWallpaper ||
      activeBackgroundType !== 'image' ||
      !backgroundImage
    ) {
      return null;
    }
    return BACKGROUND_IMAGE_MAP[backgroundImage] || backgroundImage;
  }, [isHydrated, disableWallpaper, activeBackgroundType, backgroundImage]);

  const resolvedVideoUri = useMemo(() => {
    if (
      !isHydrated ||
      disableWallpaper ||
      activeBackgroundType !== 'video' ||
      !backgroundVideo
    ) {
      return null;
    }
    return BACKGROUND_VIDEO_MAP[backgroundVideo] || backgroundVideo;
  }, [isHydrated, disableWallpaper, activeBackgroundType, backgroundVideo]);

  const opacityByIntensity: Record<NonNullable<GlobalBackgroundProps['intensity']>, string> = {
    subtle: 'var(--token-semantic-opacity-muted)',
    medium: 'var(--token-primitive-opacity-opaque)',
    strong: 'var(--token-primitive-opacity-opaque)',
  };

  const auraStyle: CSSProperties = {
    opacity: opacityByIntensity[intensity],
    backgroundImage:
      'radial-gradient(circle at 12% 18%, var(--token-semantic-colors-aura-warm) 0%, transparent 44%), radial-gradient(circle at 88% 82%, var(--token-semantic-colors-aura-cool) 0%, transparent 44%), radial-gradient(circle at 50% 50%, var(--token-semantic-colors-aura-ambient) 0%, transparent 62%)',
  };

  const blurPx =
    backgroundBlur > 0
      ? `calc(var(--token-primitive-blur-lg) * ${(backgroundBlur / 100).toFixed(2)})`
      : '0px';

  const imgTransform = `translate(${backgroundImagePosition?.x ?? 0}px, ${backgroundImagePosition?.y ?? 0}px) scale(${backgroundImagePosition?.scale ?? 1})`;

  return (
    <div
      className={`relative min-h-dvh w-full transition-colors ${className}`}
      style={{
        backgroundColor:
          isHydrated &&
          !disableWallpaper &&
          activeBackgroundType === 'color' &&
          customBackgroundColor
            ? customBackgroundColor
            : 'var(--token-semantic-colors-surface-background)',
        transitionDuration: 'var(--token-semantic-motion-duration-normal)',
      }}
    >
      {resolvedImageUri ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden"
          style={{ zIndex: 'var(--token-primitive-z-index-base)' }}
        >
          <Image
            src={resolvedImageUri}
            alt=""
            fill
            unoptimized
            priority={false}
            className="object-cover"
            style={{
              filter: `blur(${blurPx})`,
              transform: imgTransform,
            }}
          />
          <div
            className="absolute inset-0"
            style={{ backgroundColor: 'var(--token-semantic-colors-surface-scrim)' }}
          />
        </div>
      ) : resolvedVideoUri ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden"
          style={{ zIndex: 'var(--token-primitive-z-index-base)' }}
        >
          <video
            src={resolvedVideoUri}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover"
            style={{ filter: `blur(${blurPx})` }}
          />
          <div
            className="absolute inset-0"
            style={{ backgroundColor: 'var(--token-semantic-colors-surface-scrim)' }}
          />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 transition-opacity"
          style={{
            zIndex: 'var(--token-primitive-z-index-base)',
            transitionDuration: 'var(--token-semantic-motion-duration-slow)',
            ...auraStyle,
          }}
        />
      )}

      <div
        className="relative flex min-h-dvh flex-col w-full min-w-0"
        style={{ zIndex: 'var(--token-primitive-z-index-raised)' }}
      >
        {children}
      </div>
    </div>
  );
}

export const GradientBackground = GlobalBackground;
export default GlobalBackground;
