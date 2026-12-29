import officialsRaw from '../data/officials.json';
import type {
  CivicsQuestion,
  Jurisdiction,
  OfficialsDataset,
  ResolvedQuestion,
  UserSettings,
} from '../types/civics';

export const officialsData = officialsRaw as OfficialsDataset;

export function getJurisdiction(code: string): Jurisdiction {
  return (
    officialsData.jurisdictions.find((j) => j.code === code) ??
    officialsData.jurisdictions.find((j) => j.code === officialsData.defaultJurisdictionCode) ??
    officialsData.jurisdictions[0]
  );
}

export function getEffectiveRepresentative(
  settings: Pick<UserSettings, 'jurisdictionCode' | 'representativeName'>
): { name: string; isCustom: boolean } {
  const custom = settings.representativeName.trim();
  if (custom) {
    return { name: custom, isCustom: true };
  }
  const j = getJurisdiction(settings.jurisdictionCode);
  const fallback = j.defaultRepresentative?.trim() ?? '';
  if (fallback) {
    return { name: fallback, isCustom: false };
  }
  return { name: '', isCustom: false };
}

function buildNameVariants(fullName: string): string[] {
  const cleaned = fullName.trim();
  if (!cleaned) return [];
  const variants = new Set<string>([cleaned]);
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const last = parts[parts.length - 1].replace(/[,.]+$/, '');
    if (last.length >= 2 && last.toLowerCase() !== 'jr' && last.toLowerCase() !== 'sr') {
      variants.add(last);
    } else if (parts.length >= 3) {
      variants.add(parts[parts.length - 2].replace(/[,.]+$/, ''));
    }
  }
  if (cleaned === 'Chuck Schumer') {
    variants.add('Charles Schumer');
    variants.add('Charles E. Schumer');
  }
  return Array.from(variants);
}

export function resolveQuestion(
  question: CivicsQuestion,
  settings: Pick<UserSettings, 'jurisdictionCode' | 'representativeName' | 'officialOverrides'>
): ResolvedQuestion {
  const j = getJurisdiction(settings.jurisdictionCode);
  const ov = settings.officialOverrides ?? {};
  const effectiveRep = getEffectiveRepresentative(settings);

  if (!question.dynamicType) {
    return {
      ...question,
      resolvedAnswersEn: question.answersEn,
      resolvedAnswersZh: question.answersZh,
      acceptedMatchStrings: question.answersEn,
      resolvedNoteEn: question.noteEn,
      resolvedNoteZh: question.noteZh,
      isCustomOverridden: false,
    };
  }

  switch (question.dynamicType) {
    case 'president': {
      const custom = ov.president?.trim();
      if (custom) {
        return {
          ...question,
          resolvedAnswersEn: [custom],
          resolvedAnswersZh: [custom],
          acceptedMatchStrings: buildNameVariants(custom),
          resolvedNoteEn: 'Using your custom override from Settings.',
          resolvedNoteZh: '目前使用你在「設定」中自訂覆寫的姓名。',
          isCustomOverridden: true,
          officialLookupUrl: officialsData.officialLinks.testUpdates,
          dynamicLabelEn: 'Federal Officeholder',
          dynamicLabelZh: '聯邦現任官員',
        };
      }
      return {
        ...question,
        resolvedAnswersEn: [officialsData.federal.president.primary],
        resolvedAnswersZh: [officialsData.federal.president.zh],
        acceptedMatchStrings: officialsData.federal.president.accepted,
        resolvedNoteEn: `Verified ${officialsData.lastUpdated} via USCIS Test Updates.`,
        resolvedNoteZh: `資料驗證日期：${officialsData.lastUpdated}（USCIS 官方更新）。`,
        isCustomOverridden: false,
        officialLookupUrl: officialsData.officialLinks.testUpdates,
        dynamicLabelEn: 'Federal Officeholder',
        dynamicLabelZh: '聯邦現任官員',
      };
    }
    case 'vice_president': {
      const custom = ov.vicePresident?.trim();
      if (custom) {
        return {
          ...question,
          resolvedAnswersEn: [custom],
          resolvedAnswersZh: [custom],
          acceptedMatchStrings: buildNameVariants(custom),
          resolvedNoteEn: 'Using your custom override from Settings.',
          resolvedNoteZh: '目前使用你在「設定」中自訂覆寫的姓名。',
          isCustomOverridden: true,
          officialLookupUrl: officialsData.officialLinks.testUpdates,
          dynamicLabelEn: 'Federal Officeholder',
          dynamicLabelZh: '聯邦現任官員',
        };
      }
      return {
        ...question,
        resolvedAnswersEn: [officialsData.federal.vicePresident.primary],
        resolvedAnswersZh: [officialsData.federal.vicePresident.zh],
        acceptedMatchStrings: officialsData.federal.vicePresident.accepted,
        resolvedNoteEn: `Verified ${officialsData.lastUpdated} via USCIS Test Updates.`,
        resolvedNoteZh: `資料驗證日期：${officialsData.lastUpdated}（USCIS 官方更新）。`,
        isCustomOverridden: false,
        officialLookupUrl: officialsData.officialLinks.testUpdates,
        dynamicLabelEn: 'Federal Officeholder',
        dynamicLabelZh: '聯邦現任官員',
      };
    }
    case 'house_speaker': {
      const custom = ov.houseSpeaker?.trim();
      if (custom) {
        return {
          ...question,
          resolvedAnswersEn: [custom],
          resolvedAnswersZh: [custom],
          acceptedMatchStrings: buildNameVariants(custom),
          resolvedNoteEn: 'Using your custom override from Settings.',
          resolvedNoteZh: '目前使用你在「設定」中自訂覆寫的姓名。',
          isCustomOverridden: true,
          officialLookupUrl: officialsData.officialLinks.testUpdates,
          dynamicLabelEn: 'Federal Officeholder',
          dynamicLabelZh: '聯邦現任官員',
        };
      }
      return {
        ...question,
        resolvedAnswersEn: [officialsData.federal.houseSpeaker.primary],
        resolvedAnswersZh: [officialsData.federal.houseSpeaker.zh],
        acceptedMatchStrings: officialsData.federal.houseSpeaker.accepted,
        resolvedNoteEn: `Verified ${officialsData.lastUpdated} (119th Congress incumbent). Note: Democrats won the 120th House majority and nominated Hakeem Jeffries for the Jan 3, 2027 Speaker vote—verify on USCIS Test Updates or override in Settings after Jan 3, 2027.`,
        resolvedNoteZh: `資料驗證日期：${officialsData.lastUpdated}（第 119 屆國會現任）。注意：民主黨贏得第 120 屆眾議院多數並已提名 Hakeem Jeffries，預計於 2027/1/3 改選就任；若面試在 2027/1/3 之後，請確認 USCIS 更新或至「設定」覆寫。`,
        isCustomOverridden: false,
        officialLookupUrl: officialsData.officialLinks.testUpdates,
        dynamicLabelEn: 'Federal Officeholder',
        dynamicLabelZh: '聯邦現任官員',
      };
    }
    case 'chief_justice': {
      const custom = ov.chiefJustice?.trim();
      if (custom) {
        return {
          ...question,
          resolvedAnswersEn: [custom],
          resolvedAnswersZh: [custom],
          acceptedMatchStrings: buildNameVariants(custom),
          resolvedNoteEn: 'Using your custom override from Settings.',
          resolvedNoteZh: '目前使用你在「設定」中自訂覆寫的姓名。',
          isCustomOverridden: true,
          officialLookupUrl: officialsData.officialLinks.testUpdates,
          dynamicLabelEn: 'Federal Officeholder',
          dynamicLabelZh: '聯邦現任官員',
        };
      }
      return {
        ...question,
        resolvedAnswersEn: [officialsData.federal.chiefJustice.primary],
        resolvedAnswersZh: [officialsData.federal.chiefJustice.zh],
        acceptedMatchStrings: officialsData.federal.chiefJustice.accepted,
        resolvedNoteEn: `Verified ${officialsData.lastUpdated} via USCIS Test Updates.`,
        resolvedNoteZh: `資料驗證日期：${officialsData.lastUpdated}（USCIS 官方更新）。`,
        isCustomOverridden: false,
        officialLookupUrl: officialsData.officialLinks.testUpdates,
        dynamicLabelEn: 'Federal Officeholder',
        dynamicLabelZh: '聯邦現任官員',
      };
    }
    case 'state_senators': {
      const custom = ov.stateSenators?.trim();
      if (custom) {
        const list = custom
          .split(/[,;\n、，]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        return {
          ...question,
          resolvedAnswersEn: list,
          resolvedAnswersZh: list,
          acceptedMatchStrings: list.flatMap(buildNameVariants),
          resolvedNoteEn: `Custom override for ${j.nameEn}.`,
          resolvedNoteZh: `目前使用你為 ${j.nameZh} 自訂的參議員名單。`,
          isCustomOverridden: true,
          officialLookupUrl: officialsData.officialLinks.senate,
          dynamicLabelEn: j.nameEn,
          dynamicLabelZh: j.nameZh,
        };
      }
      if (j.senators.length === 0) {
        const noSenEn = `${j.nameEn} has no U.S. senators.`;
        const noSenZh = `${j.nameZh}沒有聯邦參議員。`;
        return {
          ...question,
          resolvedAnswersEn: [noSenEn],
          resolvedAnswersZh: [noSenZh],
          acceptedMatchStrings: [
            noSenEn,
            'no senators',
            'no u.s. senators',
            'does not have senators',
            'none',
          ],
          resolvedNoteEn: question.noteEn,
          resolvedNoteZh: question.noteZh,
          isCustomOverridden: false,
          officialLookupUrl: officialsData.officialLinks.senate,
          dynamicLabelEn: j.nameEn,
          dynamicLabelZh: j.nameZh,
        };
      }
      return {
        ...question,
        resolvedAnswersEn: j.senators,
        resolvedAnswersZh: j.senators.map((s) => `${s}（${j.nameZh}）`),
        acceptedMatchStrings: j.senators.flatMap(buildNameVariants),
        resolvedNoteEn: `Verified ${officialsData.lastUpdated} for ${j.nameEn}. Check senate.gov after Jan 3, 2027.`,
        resolvedNoteZh: `${j.nameZh}（資料驗證：${officialsData.lastUpdated}）。提醒：2027/1/3 新國會就任後請上 senate.gov 再次確認。`,
        isCustomOverridden: false,
        officialLookupUrl: officialsData.officialLinks.senate,
        dynamicLabelEn: j.nameEn,
        dynamicLabelZh: j.nameZh,
      };
    }
    case 'state_governor': {
      const custom = ov.stateGovernor?.trim();
      if (custom) {
        return {
          ...question,
          resolvedAnswersEn: [custom],
          resolvedAnswersZh: [custom],
          acceptedMatchStrings: buildNameVariants(custom),
          resolvedNoteEn: `Custom override for ${j.nameEn}.`,
          resolvedNoteZh: `目前使用你為 ${j.nameZh} 自訂的州長姓名。`,
          isCustomOverridden: true,
          officialLookupUrl: officialsData.officialLinks.governors,
          dynamicLabelEn: j.nameEn,
          dynamicLabelZh: j.nameZh,
        };
      }
      if (!j.governor) {
        return {
          ...question,
          resolvedAnswersEn: [j.governorNoteEn ?? 'D.C. does not have a governor.'],
          resolvedAnswersZh: [j.governorNoteZh ?? '哥倫比亞特區沒有州長。'],
          acceptedMatchStrings: [
            'D.C. does not have a governor',
            'no governor',
            'does not have a governor',
            'none',
          ],
          resolvedNoteEn: question.noteEn,
          resolvedNoteZh: question.noteZh,
          isCustomOverridden: false,
          officialLookupUrl: officialsData.officialLinks.governors,
          dynamicLabelEn: j.nameEn,
          dynamicLabelZh: j.nameZh,
        };
      }
      return {
        ...question,
        resolvedAnswersEn: [j.governor],
        resolvedAnswersZh: [`${j.governor}（${j.nameZh}）`],
        acceptedMatchStrings: buildNameVariants(j.governor),
        resolvedNoteEn: `Verified ${officialsData.lastUpdated} for ${j.nameEn}. Verify after Jan 2027 inaugurations.`,
        resolvedNoteZh: `${j.nameZh}（資料驗證：${officialsData.lastUpdated}）。部分州新任州長將於 2027 年 1 月就職，面試前請再次確認。`,
        isCustomOverridden: false,
        officialLookupUrl: officialsData.officialLinks.governors,
        dynamicLabelEn: j.nameEn,
        dynamicLabelZh: j.nameZh,
      };
    }
    case 'state_capital': {
      if (!j.capitalEn) {
        return {
          ...question,
          resolvedAnswersEn: ['D.C. is not a state and does not have a capital.'],
          resolvedAnswersZh: ['哥倫比亞特區（D.C.）不是一個州，也沒有州首府。'],
          acceptedMatchStrings: [
            'D.C. is not a state and does not have a capital',
            'not a state',
            'no capital',
            'does not have a capital',
          ],
          resolvedNoteEn: question.noteEn,
          resolvedNoteZh: question.noteZh,
          isCustomOverridden: false,
          dynamicLabelEn: j.nameEn,
          dynamicLabelZh: j.nameZh,
        };
      }
      return {
        ...question,
        resolvedAnswersEn: [j.capitalEn],
        resolvedAnswersZh: [j.capitalZh ?? j.capitalEn],
        acceptedMatchStrings: [j.capitalEn],
        resolvedNoteEn:
          j.type === 'territory'
            ? `Capital of ${j.nameEn} (U.S. territory).`
            : `Capital of ${j.nameEn}.`,
        resolvedNoteZh:
          j.type === 'territory'
            ? `${j.nameZh}（美國屬地）的首府。`
            : `${j.nameZh}的首府。`,
        isCustomOverridden: false,
        dynamicLabelEn: j.nameEn,
        dynamicLabelZh: j.nameZh,
      };
    }
    case 'us_representative': {
      if (effectiveRep.name && effectiveRep.isCustom) {
        return {
          ...question,
          resolvedAnswersEn: [effectiveRep.name],
          resolvedAnswersZh: [`${effectiveRep.name}（${j.nameZh}／你的選區）`],
          acceptedMatchStrings: buildNameVariants(effectiveRep.name),
          resolvedNoteEn: 'Saved from your local Settings. Verify your ZIP district on house.gov.',
          resolvedNoteZh: '已套用你在本機設定儲存的眾議員姓名。可隨時至 house.gov 以郵遞區號確認。',
          isCustomOverridden: true,
          officialLookupUrl: officialsData.officialLinks.house,
          dynamicLabelEn: j.nameEn,
          dynamicLabelZh: j.nameZh,
        };
      }
      if (effectiveRep.name) {
        return {
          ...question,
          resolvedAnswersEn: [effectiveRep.name],
          resolvedAnswersZh: [
            effectiveRep.name === 'Grace Meng'
              ? 'Grace Meng（孟昭文，紐約州預設 · NY-06）'
              : `${effectiveRep.name}（${j.nameZh}預設）`,
          ],
          acceptedMatchStrings: buildNameVariants(effectiveRep.name),
          resolvedNoteEn: `Default for ${j.nameEn}: ${effectiveRep.name} (re-elected Nov 2026 for the 120th Congress). Representatives vary by ZIP code—verify yours on house.gov and customize in Settings if needed.`,
          resolvedNoteZh: `目前預設為${j.nameZh}眾議員 ${effectiveRep.name}（NY-06 選區，2026 年已勝選連任第 120 屆國會）。眾議員依郵遞區號不同，可至 house.gov 查詢並在「設定」自行修改。`,
          isCustomOverridden: false,
          officialLookupUrl: officialsData.officialLinks.house,
          dynamicLabelEn: j.nameEn,
          dynamicLabelZh: j.nameZh,
        };
      }
      return {
        ...question,
        resolvedAnswersEn: [
          `Answers vary by ZIP code in ${j.nameEn}. Enter your representative in Settings or visit house.gov.`,
        ],
        resolvedAnswersZh: [
          `依你在 ${j.nameZh} 的居住地址／郵遞區號而定。請前往 house.gov 查詢並在「設定」填寫儲存。`,
        ],
        acceptedMatchStrings: [],
        resolvedNoteEn: question.noteEn,
        resolvedNoteZh: question.noteZh,
        isCustomOverridden: false,
        officialLookupUrl: officialsData.officialLinks.house,
        dynamicLabelEn: j.nameEn,
        dynamicLabelZh: j.nameZh,
      };
    }
  }
}

export interface QuizChoice {
  en: string;
  zh: string;
  isCorrect: boolean;
}

function hashSeed(n: number, salt: number): number {
  let x = (n * 2654435761 + salt * 40503) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

export function buildQuizChoices(
  resolved: ResolvedQuestion,
  jurisdictionCode: string,
  rng: () => number = Math.random
): QuizChoice[] {
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Correct option label
  let correctEn = resolved.resolvedAnswersEn[0];
  let correctZh = resolved.resolvedAnswersZh[0];

  if (resolved.requiredCount > 1 && resolved.resolvedAnswersEn.length >= resolved.requiredCount) {
    const indices = resolved.resolvedAnswersEn.map((_, idx) => idx);
    const chosen = shuffle(indices).slice(0, resolved.requiredCount).sort((a, b) => a - b);
    correctEn = chosen.map((i) => resolved.resolvedAnswersEn[i]).join(', ');
    correctZh = chosen.map((i) => resolved.resolvedAnswersZh[i]).join('、');
  } else if (!resolved.dynamicType && resolved.resolvedAnswersEn.length > 1) {
    const pick = Math.floor(rng() * Math.min(resolved.resolvedAnswersEn.length, 3));
    correctEn = resolved.resolvedAnswersEn[pick];
    correctZh = resolved.resolvedAnswersZh[pick];
  }

  let distractors: { en: string; zh: string }[] = [];

  if (!resolved.dynamicType && resolved.distractorsEn && resolved.distractorsZh) {
    distractors = resolved.distractorsEn.map((en, i) => ({
      en,
      zh: resolved.distractorsZh?.[i] ?? en,
    }));
  } else {
    const j = getJurisdiction(jurisdictionCode);
    const others = officialsData.jurisdictions.filter((item) => item.code !== j.code && item.type === 'state');
    const pickOthers = (count: number) => {
      const sorted = [...others].sort((a, b) => hashSeed(a.code.charCodeAt(0) + a.code.charCodeAt(1), resolved.id) - hashSeed(b.code.charCodeAt(0) + b.code.charCodeAt(1), resolved.id));
      return shuffle(sorted).slice(0, count);
    };

    switch (resolved.dynamicType) {
      case 'state_capital': {
        const used = new Set(resolved.resolvedAnswersEn.map((s) => s.toLowerCase()));
        const pool = others.filter((s) => s.capitalEn && !used.has(s.capitalEn.toLowerCase()));
        distractors = shuffle(pool)
          .slice(0, 3)
          .map((s) => ({
            en: s.capitalEn!,
            zh: s.capitalZh ?? s.capitalEn!,
          }));
        break;
      }
      case 'state_governor': {
        const used = new Set(resolved.resolvedAnswersEn.map((s) => s.toLowerCase()));
        const pool = others.filter((s) => s.governor && !used.has(s.governor.toLowerCase()));
        distractors = shuffle(pool)
          .slice(0, 3)
          .map((s) => ({
            en: s.governor!,
            zh: `${s.governor!}（${s.nameZh}州長）`,
          }));
        break;
      }
      case 'state_senators': {
        const used = new Set(resolved.resolvedAnswersEn.map((s) => s.toLowerCase()));
        const allSenators = others.flatMap((s) =>
          s.senators.map((name) => ({ en: name, zh: `${name}（${s.nameZh}）` }))
        );
        distractors = shuffle(allSenators.filter((item) => !used.has(item.en.toLowerCase()))).slice(0, 3);
        break;
      }
      case 'president':
        distractors = [
          { en: officialsData.federal.vicePresident.primary, zh: officialsData.federal.vicePresident.zh },
          { en: officialsData.federal.houseSpeaker.primary, zh: officialsData.federal.houseSpeaker.zh },
          { en: officialsData.federal.chiefJustice.primary, zh: officialsData.federal.chiefJustice.zh },
        ].filter((d) => !resolved.resolvedAnswersEn.some((a) => a.toLowerCase().includes(d.en.toLowerCase())));
        break;
      case 'vice_president':
        distractors = [
          { en: officialsData.federal.president.primary, zh: officialsData.federal.president.zh },
          { en: officialsData.federal.houseSpeaker.primary, zh: officialsData.federal.houseSpeaker.zh },
          { en: officialsData.federal.chiefJustice.primary, zh: officialsData.federal.chiefJustice.zh },
        ].filter((d) => !resolved.resolvedAnswersEn.some((a) => a.toLowerCase().includes(d.en.toLowerCase())));
        break;
      case 'house_speaker':
        distractors = [
          { en: officialsData.federal.president.primary, zh: officialsData.federal.president.zh },
          { en: officialsData.federal.vicePresident.primary, zh: officialsData.federal.vicePresident.zh },
          { en: officialsData.federal.chiefJustice.primary, zh: officialsData.federal.chiefJustice.zh },
        ].filter((d) => !resolved.resolvedAnswersEn.some((a) => a.toLowerCase().includes(d.en.toLowerCase())));
        break;
      case 'chief_justice':
        distractors = [
          { en: officialsData.federal.president.primary, zh: officialsData.federal.president.zh },
          { en: officialsData.federal.vicePresident.primary, zh: officialsData.federal.vicePresident.zh },
          { en: officialsData.federal.houseSpeaker.primary, zh: officialsData.federal.houseSpeaker.zh },
        ].filter((d) => !resolved.resolvedAnswersEn.some((a) => a.toLowerCase().includes(d.en.toLowerCase())));
        break;
      case 'us_representative': {
        correctZh = correctEn;
        const used = new Set(resolved.resolvedAnswersEn.map((s) => s.toLowerCase()));
        const pool = others.flatMap((s) =>
          s.senators.map((name) => ({ en: name, zh: name }))
        );
        distractors = shuffle(pool.filter((item) => !used.has(item.en.toLowerCase()))).slice(0, 3);
        break;
      }
      default: {
        const extra = pickOthers(3);
        distractors = extra.map((s) => ({
          en: s.senators[0] ?? s.governor ?? s.capitalEn ?? 'Unknown',
          zh: s.senators[0] ?? s.governor ?? s.capitalZh ?? '未知',
        }));
      }
    }

    // Ensure exactly 3 distractors
    if (distractors.length < 3) {
      const fallbacks = [
        { en: 'John Adams', zh: '約翰·亞當斯' },
        { en: 'Benjamin Franklin', zh: '班傑明·富蘭克林' },
        { en: 'Alexander Hamilton', zh: '亞歷山大·漢密爾頓' },
      ];
      for (const f of fallbacks) {
        if (distractors.length >= 3) break;
        if (!distractors.some((d) => d.en === f.en) && !resolved.resolvedAnswersEn.includes(f.en)) {
          distractors.push(f);
        }
      }
    }
  }

  return shuffle([
    { en: correctEn, zh: correctZh, isCorrect: true },
    ...distractors.slice(0, 3).map((d) => ({ en: d.en, zh: d.zh, isCorrect: false })),
  ]);
}
