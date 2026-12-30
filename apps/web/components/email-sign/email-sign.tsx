import type { Ref } from 'react';

type EmailSignProps = { title: string; titleRef?: Ref<HTMLHeadingElement> };

/** A temporary sign, the kind that asks for attention without a warning. */
export function EmailSign({ title, titleRef }: EmailSignProps) {
  return (
    <>
      <svg
        viewBox="-90 -90 180 400"
        aria-hidden="true"
        className="absolute -start-17 top-1.5 w-34 gantry:-start-22.5 gantry:top-2 gantry:w-45"
      >
        <path className="fill-gantry" d="M-5 60h10v250h-10z" />
        <g transform="rotate(45)">
          <rect
            className="fill-sign-work"
            x="-61"
            y="-61"
            width="122"
            height="122"
            rx="9"
          />
          <rect
            className="fill-none stroke-on-sign-work stroke-4"
            x="-54"
            y="-54"
            width="108"
            height="108"
            rx="5"
          />
        </g>
        <path
          className="fill-none stroke-on-sign-work stroke-8"
          strokeLinejoin="round"
          d="M-37-25h74v50h-74zM-35-22L0 7 35-22"
        />
      </svg>
      <div className="absolute -start-26 top-36 h-10 w-52 rounded-control bg-sign-work p-0.75 text-on-sign-work gantry:-start-35 gantry:top-47.5 gantry:h-13 gantry:w-70">
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="flex h-full items-center justify-center rounded-sign border-2 border-on-sign-work pt-optical text-plate font-heavy whitespace-nowrap focus-visible:outline-none gantry:text-plate-wide"
        >
          {title}
        </h1>
      </div>
    </>
  );
}
