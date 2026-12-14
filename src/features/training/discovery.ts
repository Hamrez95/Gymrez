import type { Muscle } from './trainingModel';

// Only curated movement/gear pairs may be suggested. More specific variants
// remain discoverable by name without guessing equipment from a substring.
export const choices: Record<Muscle, Record<string,string[]>> = {
  "chest": {
    "دمبل": [
      "dumbbell-bench-press",
      "incline-dumbbell-press",
      "dumbbell-fly"
    ],
    "دستگاه": [
      "machine-chest-press",
      "pec-deck"
    ],
    "وزن بدن": [
      "push-up",
      "knee-push-up"
    ],
    "هالتر": [
      "bench-press"
    ],
    "سیم‌کش": [
      "cable-fly"
    ],
    "کش": [
      "band-chest-fly"
    ]
  },
  "shoulder": {
    "دمبل": [
      "standing-dumbbell-press",
      "seated-dumbbell-press"
    ],
    "دستگاه": [
      "machine-shoulder-press",
      "machine-lateral-raise"
    ],
    "سیم‌کش": [
      "cable-lateral-raise"
    ],
    "کتل‌بل": [
      "kettlebell-arnold-press"
    ],
    "وزن بدن": [
      "pike-push-up"
    ]
  },
  "rearDelt": {
    "دستگاه": [
      "reverse-pec-deck"
    ],
    "سیم‌کش": [
      "cable-rear-delt-fly",
      "cable-bent-over-rear-delt-raise"
    ],
    "کش": [
      "band-reverse-fly"
    ]
  },
  "upperBack": {
    "دمبل": [
      "dumbbell-bent-over-row"
    ],
    "دستگاه": [
      "machine-row"
    ],
    "هالتر": [
      "barbell-row"
    ],
    "کش": [
      "banded-row"
    ],
    "حلقه": [
      "ring-row"
    ]
  },
  "lats": {
    "بارفیکس": [
      "pull-up",
      "neutral-grip-pull-up"
    ],
    "سیم‌کش": [
      "lat-pulldown",
      "straight-arm-pulldown"
    ],
    "دمبل": [
      "one-arm-dumbbell-row"
    ],
    "دستگاه": [
      "assisted-pull-up"
    ],
    "کش": [
      "banded-lat-pulldown"
    ]
  },
  "biceps": {
    "دمبل": [
      "hammer-curl",
      "incline-dumbbell-curl",
      "seated-dumbbell-curl",
      "cross-body-hammer-curl"
    ],
    "دستگاه": [
      "machine-biceps-curl"
    ],
    "سیم‌کش": [
      "single-arm-cable-curl",
      "cable-curl"
    ],
    "کش": [
      "band-biceps-curl"
    ],
    "حلقه": [
      "ring-bicep-curl"
    ]
  },
  "triceps": {
    "سیم‌کش": [
      "rope-tricep-pushdown",
      "single-arm-cable-pushdown"
    ],
    "هالتر": [
      "close-grip-bench-press"
    ],
    "دمبل": [
      "dumbbell-overhead-tricep-extension",
      "dumbbell-lying-triceps-extension"
    ],
    "دستگاه": [
      "machine-triceps-extension"
    ],
    "وزن بدن": [
      "diamond-push-up"
    ]
  },
  "forearm": {
    "دمبل": [
      "dumbbell-reverse-curl"
    ],
    "هالتر": [
      "reverse-curl"
    ],
    "بارفیکس": [
      "dead-hang"
    ],
    "گریپر": [
      "handgrip"
    ]
  },
  "abs": {
    "وزن بدن": [
      "crunch",
      "reverse-crunch",
      "dead-bug",
      "plank"
    ],
    "سیم‌کش": [
      "cable-crunch"
    ],
    "بارفیکس": [
      "hanging-knee-raise",
      "hanging-leg-raise"
    ]
  },
  "obliques": {
    "وزن بدن": [
      "bicycle-crunch",
      "side-plank"
    ],
    "سیم‌کش": [
      "pallof-press",
      "cable-woodchop"
    ],
    "کش": [
      "banded-pallof-press"
    ]
  },
  "glutes": {
    "دمبل": [
      "dumbbell-sumo-deadlift",
      "dumbbell-glute-bridge"
    ],
    "هالتر": [
      "sumo-deadlift",
      "barbell-glute-bridge"
    ],
    "وزن بدن": [
      "glute-bridge",
      "single-leg-glute-bridge"
    ],
    "کش": [
      "banded-kickback"
    ],
    "دستگاه": [
      "machine-glute-kickback"
    ]
  },
  "quads": {
    "دمبل": [
      "dumbbell-squat",
      "dumbbell-lateral-lunge"
    ],
    "دستگاه": [
      "leg-extension",
      "leg-press"
    ],
    "هالتر": [
      "front-squat"
    ],
    "وزن بدن": [
      "bodyweight-squat",
      "wall-sit"
    ],
    "اسمیت": [
      "smith-machine-squat"
    ],
    "کتل‌بل": [
      "kettlebell-goblet-squat"
    ]
  },
  "hamstrings": {
    "دمبل": [
      "dumbbell-romanian-deadlift"
    ],
    "دستگاه": [
      "lying-leg-curl",
      "seated-leg-curl"
    ],
    "وزن بدن": [
      "bodyweight-romanian-deadlift",
      "lying-hamstring-walkout"
    ],
    "کتل‌بل": [
      "kettlebell-romanian-deadlift"
    ]
  },
  "calves": {
    "دستگاه": [
      "leg-press-calf-raise"
    ],
    "دمبل": [
      "dumbbell-seated-one-leg-calf-raise"
    ],
    "وزن بدن": [
      "bodyweight-single-leg-calf-raise"
    ],
    "کش": [
      "band-calf-raise"
    ]
  }
};
export const movementNames:Record<string,string> = {
  "dumbbell-bench-press": "پرس سینه دمبل",
  "incline-dumbbell-press": "پرس بالاسینه دمبل",
  "dumbbell-fly": "قفسه سینه دمبل",
  "machine-chest-press": "پرس سینه دستگاه",
  "pec-deck": "پروانه سینه",
  "push-up": "شنا سوئدی",
  "knee-push-up": "شنا روی زانو",
  "bench-press": "پرس سینه هالتر",
  "cable-fly": "قفسه سینه سیم‌کش",
  "band-chest-fly": "قفسه سینه با کش",
  "standing-dumbbell-press": "پرس سرشانه دمبل ایستاده",
  "seated-dumbbell-press": "پرس سرشانه دمبل نشسته",
  "machine-shoulder-press": "پرس سرشانه دستگاه",
  "machine-lateral-raise": "نشر جانب دستگاه",
  "cable-lateral-raise": "نشر جانب سیم‌کش",
  "kettlebell-arnold-press": "پرس آرنولدی با کتل‌بل",
  "pike-push-up": "شنا پایک",
  "reverse-pec-deck": "پروانه معکوس دستگاه",
  "cable-rear-delt-fly": "نشر معکوس سیم‌کش",
  "cable-bent-over-rear-delt-raise": "نشر خم سیم‌کش",
  "band-reverse-fly": "نشر معکوس با کش",
  "dumbbell-bent-over-row": "پارویی خم دمبل",
  "machine-row": "پارویی دستگاه",
  "barbell-row": "پارویی هالتر",
  "banded-row": "پارویی با کش",
  "ring-row": "پارویی با حلقه",
  "pull-up": "بارفیکس",
  "neutral-grip-pull-up": "بارفیکس دست موازی",
  "lat-pulldown": "لت از بالا",
  "straight-arm-pulldown": "لت دست صاف",
  "one-arm-dumbbell-row": "زیر بغل دمبل تک‌دست",
  "assisted-pull-up": "بارفیکس کمکی دستگاه",
  "banded-lat-pulldown": "لت با کش",
  "hammer-curl": "جلو بازو چکشی",
  "incline-dumbbell-curl": "جلو بازو دمبل روی میز شیب‌دار",
  "seated-dumbbell-curl": "جلو بازو دمبل نشسته",
  "cross-body-hammer-curl": "جلو بازو چکشی ضربدری",
  "machine-biceps-curl": "جلو بازو دستگاه",
  "single-arm-cable-curl": "جلو بازو سیم‌کش تک‌دست",
  "cable-curl": "جلو بازو سیم‌کش",
  "band-biceps-curl": "جلو بازو با کش",
  "ring-bicep-curl": "جلو بازو با حلقه",
  "rope-tricep-pushdown": "پشت بازو سیم‌کش طنابی",
  "single-arm-cable-pushdown": "پشت بازو سیم‌کش تک‌دست",
  "close-grip-bench-press": "پرس سینه دست جمع",
  "dumbbell-overhead-tricep-extension": "پشت بازو دمبل بالای سر",
  "dumbbell-lying-triceps-extension": "پشت بازو دمبل خوابیده",
  "machine-triceps-extension": "پشت بازو دستگاه",
  "diamond-push-up": "شنا الماسی",
  "dumbbell-reverse-curl": "جلو بازو دمبل دست برعکس",
  "reverse-curl": "جلو بازو هالتر دست برعکس",
  "dead-hang": "آویزان شدن از بارفیکس",
  "handgrip": "تقویت پنجه با گریپر",
  "crunch": "کرانچ",
  "reverse-crunch": "کرانچ معکوس",
  "dead-bug": "ددباگ",
  "plank": "پلانک",
  "cable-crunch": "کرانچ سیم‌کش",
  "hanging-knee-raise": "بالا آوردن زانو آویزان",
  "hanging-leg-raise": "بالا آوردن پا آویزان",
  "bicycle-crunch": "کرانچ دوچرخه",
  "side-plank": "پلانک پهلو",
  "pallof-press": "پرس پالوف سیم‌کش",
  "cable-woodchop": "چرخش مورب سیم‌کش",
  "banded-pallof-press": "پرس پالوف با کش",
  "dumbbell-sumo-deadlift": "ددلیفت سومو دمبل",
  "dumbbell-glute-bridge": "پل باسن دمبل",
  "sumo-deadlift": "ددلیفت سومو هالتر",
  "barbell-glute-bridge": "پل باسن هالتر",
  "glute-bridge": "پل باسن",
  "single-leg-glute-bridge": "پل باسن تک‌پا",
  "banded-kickback": "کیک‌بک باسن با کش",
  "machine-glute-kickback": "کیک‌بک باسن دستگاه",
  "dumbbell-squat": "اسکوات دمبل",
  "dumbbell-lateral-lunge": "لانج جانبی دمبل",
  "leg-extension": "جلو پا دستگاه",
  "leg-press": "پرس پا",
  "front-squat": "اسکوات از جلو",
  "bodyweight-squat": "اسکوات وزن بدن",
  "wall-sit": "نشستن دیواری",
  "smith-machine-squat": "اسکوات اسمیت",
  "kettlebell-goblet-squat": "اسکوات گابلت با کتل‌بل",
  "dumbbell-romanian-deadlift": "ددلیفت رومانیایی دمبل",
  "lying-leg-curl": "پشت پا خوابیده",
  "seated-leg-curl": "پشت پا نشسته",
  "bodyweight-romanian-deadlift": "ددلیفت رومانیایی وزن بدن",
  "lying-hamstring-walkout": "قدم‌زدن پاشنه در حالت پل",
  "kettlebell-romanian-deadlift": "ددلیفت رومانیایی کتل‌بل",
  "leg-press-calf-raise": "ساق پا دستگاه پرس پا",
  "dumbbell-seated-one-leg-calf-raise": "ساق پا دمبل نشسته تک‌پا",
  "bodyweight-single-leg-calf-raise": "ساق پا تک‌پا با وزن بدن",
  "band-calf-raise": "ساق پا با کش"
};

export function plates(total:number,bar:number) {
  if (!Number.isFinite(total+bar) || total < bar || bar <= 0 || total > 1000 || !Number.isInteger((total-bar)/2.5)) return;
  let left = (total-bar)/2;
  return [20,10,5,2.5,1.25].flatMap(weight=>{
    const count = Math.floor(left/weight);
    left -= weight*count;
    return Array<number>(count).fill(weight);
  });
}
