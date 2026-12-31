// Zero is the middle of the window and the line of the floor, so a wider one
// only shows more of the workshop, and a shorter one cuts the ceiling.
const HALF_WIDTH = 1800;
const ABOVE_FLOOR = 760;
const BELOW_FLOOR = 200;

const w = HALF_WIDTH;

/** Where the road ends: the workshop behind the clipboard, out of focus. */
export function Workshop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 hidden overflow-hidden sm:block"
    >
      <svg
        viewBox={`${-w} ${-ABOVE_FLOOR} ${2 * w} ${ABOVE_FLOOR + BELOW_FLOOR}`}
        className="absolute start-1/2 bottom-0 -ms-450 h-240 w-900 max-w-none overflow-visible opacity-55 blur-xs"
      >
        <Room />
        <Shelves />
        <Tires />
        <Gate />
        <Drawers />
        <ToolBoard />
        <Lift />
        <Lamps />
      </svg>
    </div>
  );
}

function Room() {
  return (
    <>
      {/* Tall enough for a monitor on its side. */}
      <path className="fill-workshop-wall" d={`M${-w} -3000H${w}V0H${-w}z`} />
      <path className="fill-workshop-tile" d={`M${-w} -230H${w}V0H${-w}z`} />
      <path
        className="fill-sign-car"
        d={`M${-w} -242H${w}v12H${-w}zM${-w} -14H${w}V0H${-w}z`}
      />
      <path
        className="fill-workshop-floor"
        d={`M${-w} 0H${w}V${BELOW_FLOOR}H${-w}z`}
      />
    </>
  );
}

/** The same landscape as the highway of the signed-out screens. */
function Gate() {
  return (
    <>
      <path className="fill-sky" d="M-806 -560h460V0h-460z" />
      <circle className="fill-sun" cx="-576" cy="-230" r="46" />
      <path
        className="fill-hill-far"
        d="M-806 -262C-730 -262 -680 -200 -600 -220S-430 -300 -346 -266V0H-806z"
      />
      <path
        className="fill-hill-near"
        d="M-806 -202C-690 -206 -600 -188 -540 -192S-400 -214 -346 -210V0H-806z"
      />
      <path className="fill-asphalt" d="M-584 -194h16L-356 0H-796z" />
      <path
        className="fill-on-solid"
        d="M-577.5 -188h3l1 14h-5zM-579 -164h6l2 22h-10zM-582 -128h12l4 34h-20zM-587 -76h22l7 56h-36z"
      />
      <path className="fill-gantry" d="M-806 -560h460v120h-460z" />
      <path
        className="fill-sign-settings"
        d="M-832 -586h512V0h-26v-560h-460V0h-26zM-806 -440h460v10h-460z"
      />
    </>
  );
}

function Shelves() {
  return (
    <>
      <path
        className="fill-clipboard"
        d="M-1530 -470h380v12h-380zM-1530 -330h380v12h-380z"
      />
      <path
        className="fill-sign-list"
        d="M-1510 -548h200v78h-200zM-1364 -420h22v16h12l18 22v52h-56v-74h4z"
      />
      <path className="fill-cabinet" d="M-1272 -526h44v56h-44z" />
      <path
        className="fill-sign-car"
        d="M-1216 -514h44v44h-44zM-1504 -420h22v16h12l18 22v52h-56v-74h4z"
      />
      <path className="fill-asphalt" d="M-1286 -392h112v62h-112z" />
    </>
  );
}

function Tires() {
  return (
    <>
      {[0, 1, 2, 3].map((below) => (
        <rect
          key={below}
          className="fill-asphalt"
          x="-1052"
          y={-56 - below * 58}
          width="184"
          height="54"
          rx="16"
        />
      ))}
      <circle className="fill-asphalt" cx="-1340" cy="-110" r="110" />
      <circle className="fill-gantry" cx="-1340" cy="-110" r="64" />
    </>
  );
}

function Drawers() {
  return (
    <>
      <path
        className="fill-sign-car"
        d="M406 -432h22v16h12l18 22v52h-56v-74h4z"
      />
      <path
        className="fill-sign-list"
        d="M476 -432h22v16h12l18 22v52h-56v-74h4z"
      />
      <path className="fill-asphalt" d="M564 -404h112v62h-112z" />
      <path className="fill-on-solid/70" d="M580 -386h80v26h-80z" />
      <path className="fill-cabinet" d="M360 -342h330v312h-330z" />
      <path
        className="fill-sign-settings"
        d="M352 -342h346v14h-346zM360 -276h330v4h-330zM360 -224h330v4h-330zM360 -160h330v4h-330zM360 -96h330v4h-330z"
      />
      <path
        className="fill-gantry"
        d="M450 -308h150v7h-150zM450 -260h150v7h-150zM450 -208h150v7h-150zM450 -144h150v7h-150zM450 -80h150v7h-150z"
      />
      <circle className="fill-asphalt" cx="400" cy="-15" r="15" />
      <circle className="fill-asphalt" cx="650" cy="-15" r="15" />
    </>
  );
}

const WRENCHES = [128, 118, 108, 98, 88, 78];

function ToolBoard() {
  return (
    <>
      <path className="fill-clipboard" d="M345 -640h360v170h-360z" />
      {WRENCHES.map((length, i) => (
        <g
          key={length}
          className="fill-gantry"
          transform={`translate(${378 + i * 42} -616)`}
        >
          <circle r="10" />
          <path
            d={`M-4 0h8V${length - 20}l9 10-3 14h-6v-12h-8v12h-6l-3-14 9-10z`}
          />
        </g>
      ))}
      <path className="fill-gantry" d="M643 -622h24l-4 46h-16z" />
      <path
        className="fill-sign-car"
        d="M646 -580h9l-8 92h-10zM655 -580h9l9 92h-10z"
      />
    </>
  );
}

function Lift() {
  return (
    <>
      <path
        className="fill-sign-list"
        d="M776 -664h578V0h30v-16h-108V0h30v-630H824V0h30v-16H746V0h30z"
      />
      <path
        className="fill-cabinet"
        d="M768 -250h64v70h-64zM1298 -250h64v70h-64z"
      />
      <path
        className="fill-sign-settings"
        d="M832 -212h150v20h-150zM1148 -212h150v20h-150z"
      />
    </>
  );
}

function Lamps() {
  return (
    <>
      {[-1340, -576, 530, 1065].map((x) => (
        <g key={x} transform={`translate(${x} -680)`}>
          <path
            className="fill-sign-settings"
            d="M-2 -2400h4V-42C36 -42 66 -28 70 0H-70C-66 -28 -36 -42 -2 -42z"
          />
          <path className="fill-sun" d="M-58 0H58V7H-58z" />
        </g>
      ))}
    </>
  );
}
