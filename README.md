<div dir="rtl">

# מיתר ושמיים

מוזיקה, מספרים ויקום: [tkamar.github.io/string-and-sky](https://tkamar.github.io/string-and-sky/)

אתר לימוד חופשי בעברית, מאפס. לומדים לנגן בפסנתר או בגיטרה ב־20 צעדים, עם מאמן שמקשיב לכלי, ולצד זה 6 הכנות ו־11 יחידות על מוזיקה, מספרים ויקום. יש גם מעבדת צליל, טיונר ומטרונום, 18 פרקי פודקאסט, אימון יומי, מילון ומבחן.

השיטה והמחקר שמאחוריה: [docs/SPEC.md](docs/SPEC.md).

## איפה משנים דברים

| מה | איפה |
| --- | --- |
| שם האתר והכתובת | `src/data/brand.json` |
| טקסט של שיעור | `src/content/lessons` |
| צעדי הנגינה והתרגילים | `src/data/play.js`, ואחר כך `python3 scripts/engrave.py` |
| תסריט של פרק בפודקאסט | `src/content/episodes`, ואז הקלטה מחדש (למטה) |
| העולם התלת־ממדי | `src/lib/world.js` ו־`src/lib/sky.js` |
| מילון, מבחן, כרטיסיות | `src/data` |
| תחנות המעבדה | `src/lib/lab.js` |
| צבעים וגופנים | `src/styles/global.css` |

אפשר לערוך קובץ ישירות באתר של GitHub. כל שמירה בענף `main` בונה את האתר, בודקת את הקישורים ומעלה גרסה חדשה תוך כמה דקות.

## הפעלה במחשב

צריך Node 24.

</div>

```
npm install
npm run dev
```

<div dir="rtl">

## הקלטת הפודקאסט מחדש

מי שמשנה תסריט צריך להקליט שוב את הפרק. עד אז האתר קורא אותו בקול של המכשיר. מורידים את שני המודלים (כ־900MB) לתיקייה אחת, `blue3` מתוך [BlueV3-onnx](https://huggingface.co/notmax123/BlueV3-onnx) ו־`rk` מתוך [RenikudPlus](https://huggingface.co/notmax123/RenikudPlus), ומריצים:

</div>

```
pip install blue-onnx renikud-plus soundfile playwright
python3 scripts/voice.py MODELS OUT u3
npx astro dev --port 4400
python3 scripts/podcast.py OUT u3
```

<div dir="rtl">

מילים שנהגות לא נכון מתקנים ברשימה `SAY` בתחילת `scripts/voice.py`.

## פרטיות

אין חשבונות ואין מעקב. הצליל מהמיקרופון מנותח במכשיר ולא נשלח. ההתקדמות של הלומדים נשמרת רק בדפדפן שלהם.

## קרדיטים

- הגופנים Karantina ו־Assistant, ברישיון SIL Open Font License.
- הפסנתר: Salamander Grand Piano של Alexander Holm, CC BY 3.0.
- הגיטרה: tonejs-instruments, CC BY 3.0.
- הקול: BlueV3, על בסיס LibriTTS-R, CC BY 4.0.
- התווים: VexFlow, MIT. התלת־ממד: Three.js, MIT.

</div>
