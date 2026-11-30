import { getKnowledgeData } from './ragRetriever.mjs';

export const OUTCOMES = {
  POTENTIALLY_ELIGIBLE: 'Potentially eligible',
  POSSIBLY_ELIGIBLE: 'Possibly eligible — more information required',
  DOES_NOT_MEET: 'Does not appear to meet a specific verified requirement',
  OFFICIAL_VERIFICATION: 'Official verification required',
  INSUFFICIENT_INFO: 'Insufficient or outdated scheme information',
};

function assessSingleScheme(scheme, ctx) {
  const satisfied = [];
  const missing = [];
  const exclusions = [];
  let outcome = OUTCOMES.POSSIBLY_ELIGIBLE;
  let whyApplies = '';
  let priorityScore = 0;

  const isAP = ctx.state === 'Andhra Pradesh' || !ctx.state;
  const age = ctx.patientAge;
  const isDependantChild = ctx.patientRelationship === 'son' || ctx.patientRelationship === 'daughter';
  const isDependantParent =
    ctx.patientRelationship === 'father' ||
    ctx.patientRelationship === 'mother' ||
    ctx.patientRelationship === 'parent';

  switch (scheme.id) {
    case 'ab-pmjay-vaya-vandana': {
      if (age !== null && age >= 70) {
        satisfied.push(`Patient age is ${age} (meets 70+ universal criterion)`);
        priorityScore += 95;
        if (ctx.existingCoverage.includes('cghs') || ctx.existingCoverage.includes('echs')) {
          outcome = OUTCOMES.OFFICIAL_VERIFICATION;
          whyApplies =
            'Citizens aged 70+ qualify universally regardless of income, but CGHS/ECHS beneficiaries cannot use both simultaneously and must choose one.';
          exclusions.push('Must opt out of CGHS/ECHS/CAPF if choosing Vay Vandana (cannot draw both concurrently).');
        } else {
          outcome = OUTCOMES.POTENTIALLY_ELIGIBLE;
          whyApplies =
            'Universal ₹5 lakh/year coverage for all Indian citizens aged 70+ irrespective of income; coexists with private insurance and ESIC.';
          if (ctx.existingCoverage.includes('private')) {
            satisfied.push('Private health insurance does NOT disqualify 70+ Vay Vandana');
          }
        }
      } else if (age !== null && age < 70) {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = `Ayushman Vay Vandana strictly requires age 70+ (patient age is ${age}).`;
        exclusions.push('Patient is currently under 70 years.');
      } else {
        outcome = OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies = 'Universal ₹5 lakh/year senior cover applies if the patient is aged 70 or above.';
        missing.push('Patient age (to verify whether 70+ applies)');
      }
      break;
    }

    case 'ab-pmjay-base': {
      if (ctx.rationCard === 'white_rice' || ctx.rationCard === 'aay' || ctx.incomeTier === 'bpl_low') {
        satisfied.push('Economically vulnerable / NFSA ration card indicator present');
        outcome = OUTCOMES.OFFICIAL_VERIFICATION;
        whyApplies =
          'Up to ₹5 lakh/year family floater for SECC 2011 and NHA-integrated state/NFSA beneficiary lists (verification on beneficiary.nha.gov.in is mandatory).';
        priorityScore += 68;
      } else if (ctx.employmentType === 'central_govt' || ctx.employmentType === 'state_govt') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'Regular government employees are normally covered under EHS/CGHS rather than SECC-targeted base PM-JAY.';
        exclusions.push('SECC/NFSA vulnerability targeting normally excludes regular government cadre.');
      } else {
        outcome = OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies = 'Eligibility depends on listing in SECC 2011 or integrated state welfare databases.';
        missing.push('Ration card / SECC beneficiary lookup at beneficiary.nha.gov.in');
        priorityScore += 35;
      }
      break;
    }

    case 'ap-ntr-vaidya-seva': {
      if (ctx.state && ctx.state !== 'Andhra Pradesh') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = `Dr. NTR Vaidya Seva is limited to permanent residents of Andhra Pradesh (current state: ${ctx.state}).`;
        exclusions.push('Requires Andhra Pradesh residency.');
        break;
      }
      if (
        (ctx.employmentType === 'state_govt' || ctx.employmentType === 'central_govt') &&
        ctx.employmentMode !== 'contractual'
      ) {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies =
          'Regular government employees and pensioners are covered under EHS/CGHS rather than Dr. NTR Vaidya Seva.';
        exclusions.push('Regular government employees/pensioners are routed to EHS/CGHS.');
        break;
      }
      if (!ctx.state) {
        missing.push('Confirmation of Andhra Pradesh residency');
      } else {
        satisfied.push('Andhra Pradesh residency');
      }

      if (ctx.rationCard === 'white_rice' || ctx.rationCard === 'aay' || ctx.incomeTier === 'under_5lakh' || ctx.incomeTier === 'bpl_low') {
        satisfied.push('Rice/White Ration Card or annual income <= ₹5,00,000');
        if (ctx.employmentMode === 'contractual') {
          satisfied.push('Contractual/outsourced workers <= ₹5 lakh/year are explicitly included');
        }
        outcome = ctx.state === 'Andhra Pradesh' ? OUTCOMES.POTENTIALLY_ELIGIBLE : OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies =
          'Provides cashless coverage up to ₹25 lakh/family/year across 3,257+ procedures for AP families with a Rice/White Ration Card or income <= ₹5 lakh.';
        priorityScore += 92;
      } else if (ctx.incomeTier === 'above_5lakh') {
        outcome = OUTCOMES.INSUFFICIENT_INFO;
        whyApplies =
          'Legacy rules limit Dr. NTR Vaidya Seva to <= ₹5 lakh annual income, though AP G.O.Ms.No. 122 introduces a Hybrid Universal Health Policy rollout. Verify active card status via helpline 104.';
        exclusions.push('Annual income above ₹5 lakh exceeded legacy ceiling (policy transition under G.O.Ms.No. 122).');
        priorityScore += 45;
      } else {
        outcome = OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies =
          'Flagship AP health cover up to ₹25 lakh/year if the family holds an AP Rice/White Ration Card or earns <= ₹5 lakh/year.';
        missing.push('AP Rice/White Ration Card status or annual income bracket');
        priorityScore += 65;
      }
      break;
    }

    case 'ap-ehs': {
      if (ctx.state && ctx.state !== 'Andhra Pradesh') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'AP EHS applies only to Andhra Pradesh State Government employees and pensioners.';
        exclusions.push('Non-AP jurisdiction.');
        break;
      }
      if (ctx.employmentType === 'contractual_govt') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies =
          'Contractual and outsourced staff generally do not qualify for regular AP EHS pensioner/cadre benefits unless explicitly notified by an AP Finance GO (check Dr. NTR Vaidya Seva instead if earning <= ₹5L).';
        exclusions.push('Regular state cadre/pensioner employment required.');
        break;
      }
      if (ctx.employmentType === 'state_govt') {
        satisfied.push('AP State Government employee / pensioner link');
        // Check dependant child / parent rules carefully (Section 6)
        if (isDependantChild) {
          if (ctx.patientRelationship === 'son') {
            if (age !== null && age >= 25 && !ctx.disabilityDisclosed) {
              outcome = OUTCOMES.DOES_NOT_MEET;
              whyApplies =
                'Under AP EHS rules, unemployed sons are covered only strictly below age 25 (unless permanently disabled and unable to earn).';
              exclusions.push('Son aged 25+ is not eligible as a dependant unless permanently disabled.');
              break;
            }
            if (ctx.patientEarning === true) {
              outcome = OUTCOMES.DOES_NOT_MEET;
              whyApplies = 'Employed/earning sons do not qualify as EHS dependants.';
              exclusions.push('Son is earning.');
              break;
            }
            if (age !== null && age < 25) satisfied.push('Son below age 25');
            else if (ctx.disabilityDisclosed) satisfied.push('Permanent disability exemption removes age 25 limit');
            else missing.push("Son's age and unemployed status");
          } else if (ctx.patientRelationship === 'daughter') {
            if (ctx.patientMaritalStatus === 'married' || ctx.patientEarning === true) {
              outcome = OUTCOMES.DOES_NOT_MEET;
              whyApplies =
                'Under AP EHS, married or employed daughters are excluded (unmarried, unemployed, divorced, or deserted daughters remain eligible without an age cap).';
              exclusions.push('Daughter must be unmarried/divorced/deserted and unemployed.');
              break;
            }
            if (ctx.patientMaritalStatus === 'unmarried' || ctx.patientMaritalStatus === 'widowed_divorced') {
              satisfied.push('Unmarried/divorced/deserted daughter (no upper age limit)');
            } else {
              missing.push("Daughter's marital and employment status");
            }
          }
        } else if (isDependantParent && ctx.employmentHolder === 'self') {
          satisfied.push('Dependent parent rule: biological OR adoptive parents allowed (not both)');
          missing.push('Confirmation of financial dependency on employee & DDO enrollment on EHS card');
        }

        if (missing.length === 0) {
          outcome = OUTCOMES.POTENTIALLY_ELIGIBLE;
          whyApplies =
            'Covers regular AP State Government employees, state pensioners, and eligible dependants for cashless care at EHS network hospitals.';
        } else {
          outcome = OUTCOMES.POSSIBLY_ELIGIBLE;
          whyApplies =
            'AP State Government employees/pensioners qualify for EHS, subject to dependant criteria.';
        }
        priorityScore += 94;
      } else {
        if (!ctx.employmentType) {
          missing.push('Whether anyone in the family is a regular AP State Government employee/pensioner');
        }
        outcome = ctx.employmentType ? OUTCOMES.DOES_NOT_MEET : OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies = 'Applies exclusively to regular AP State Government employees, pensioners, and eligible dependants.';
      }
      break;
    }

    case 'ap-medical-reimbursement': {
      if (ctx.employmentType === 'state_govt' && (!ctx.state || isAP)) {
        satisfied.push('Regular AP State Government employee / pensioner link');
        outcome = ctx.hospitalType === 'private_non_empaneled' || ctx.hospitalType === 'government'
          ? OUTCOMES.POTENTIALLY_ELIGIBLE
          : OUTCOMES.OFFICIAL_VERIFICATION;
        whyApplies =
          'Parallel reimbursement under APIMA Rules, 1972 (at CGHS Hyderabad/Delhi rates) when cashless EHS is not availed in emergencies or recognized hospitals.';
        priorityScore += 76;
      } else {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'Restricted to regular AP State Government employees and pensioners.';
        exclusions.push('Not open to non-government or contractual employees.');
      }
      break;
    }

    case 'cghs': {
      if (ctx.employmentType === 'central_govt') {
        satisfied.push('Central Government employee / civil pensioner link');
        if (isDependantChild) {
          if (ctx.patientRelationship === 'son') {
            if (age !== null && age >= 25 && !ctx.disabilityDisclosed) {
              outcome = OUTCOMES.DOES_NOT_MEET;
              whyApplies =
                'Under CGHS rules, a son is covered only until age 25, marriage, or starting earning (whichever is earlier), unless certified permanently disabled (>=40% RPwD).';
              exclusions.push('Son aged 25+ exceeds CGHS child dependency age limit.');
              break;
            }
            if (ctx.patientEarning === true || ctx.patientMaritalStatus === 'married') {
              outcome = OUTCOMES.DOES_NOT_MEET;
              whyApplies = 'Earning or married sons are not eligible under CGHS dependency rules.';
              exclusions.push('Son is earning or married.');
              break;
            }
            if (age !== null && age < 25) satisfied.push('Son under age 25');
            else if (ctx.disabilityDisclosed) satisfied.push('Permanent disability exemption applies');
            else missing.push("Son's age, marital status, and earning status");
          } else if (ctx.patientRelationship === 'daughter') {
            if (ctx.patientMaritalStatus === 'married' || ctx.patientEarning === true) {
              outcome = OUTCOMES.DOES_NOT_MEET;
              whyApplies = 'Married or earning daughters do not qualify as CGHS dependants.';
              exclusions.push('Daughter must be unmarried (or eligible widowed/divorced/separated) and not earning.');
              break;
            }
            satisfied.push('Unmarried/unemployed daughters have no upper age limit under CGHS');
          }
        } else if (isDependantParent) {
          if (ctx.parentMonthlyIncomeUnder9k === false) {
            outcome = OUTCOMES.DOES_NOT_MEET;
            whyApplies =
              'CGHS dependent parent monthly income from all sources must not exceed ₹9,000/month + Dearness Relief.';
            exclusions.push('Parent monthly income exceeds ₹9,000 + DR ceiling.');
            break;
          }
          if (ctx.parentMonthlyIncomeUnder9k === true) {
            satisfied.push('Parent monthly income within ₹9,000 + DR limit');
          } else {
            missing.push('Whether dependent parent monthly income from all sources is <= ₹9,000 + DR and normally residing with cardholder');
          }
        }

        if (age !== null && age >= 70) {
          exclusions.push('Cannot simultaneously draw CGHS and AB PM-JAY Vay Vandana (must choose one).');
        }
        outcome = missing.length === 0 ? OUTCOMES.POTENTIALLY_ELIGIBLE : OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies =
          'Provides comprehensive OPD and IPD hospitalization coverage for serving/retired Central Civil employees and eligible dependants.';
        priorityScore += 93;
      } else {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'CGHS applies to Central Government Civil employees, pensioners, and their eligible dependants.';
        exclusions.push('Requires Central Civil employment/pension link.');
      }
      break;
    }

    case 'echs': {
      if (ctx.employmentType === 'defence_ex_serviceman') {
        satisfied.push('Ex-serviceman / Armed Forces pensioner link');
        if (isDependantParent && ctx.parentMonthlyIncomeUnder9k === false) {
          outcome = OUTCOMES.DOES_NOT_MEET;
          whyApplies = 'ECHS parent dependency requires combined monthly income <= ₹9,000 + DR and normal residence with the ESM.';
          exclusions.push('Parent income exceeds ₹9,000 + DR limit.');
          break;
        }
        if (ctx.patientRelationship === 'son' && age !== null && age >= 25 && !ctx.disabilityDisclosed) {
          outcome = OUTCOMES.DOES_NOT_MEET;
          whyApplies = 'ECHS covers dependent sons until age 25 (unless permanently disabled).';
          exclusions.push('Son aged 25+ without certified permanent disability.');
          break;
        }
        if (isDependantParent && ctx.parentMonthlyIncomeUnder9k === null) {
          missing.push('Confirmation that parent monthly income <= ₹9,000 + DR and normally resides with the ESM');
        }
        if (age !== null && age >= 70) {
          exclusions.push('Choice rule: ECHS 70+ beneficiaries cannot concurrently draw AB PM-JAY Vay Vandana.');
        }
        outcome = missing.length === 0 ? OUTCOMES.POTENTIALLY_ELIGIBLE : OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies = 'Cashless care via ECHS Polyclinics, Service Hospitals, and empaneled civil hospitals.';
        priorityScore += 93;
      } else {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'ECHS is strictly for Armed Forces Ex-Servicemen pensioners and eligible dependants.';
        exclusions.push('Requires ESM pensioner status.');
      }
      break;
    }

    case 'esic': {
      if (ctx.employmentType === 'private_formal' || ctx.existingCoverage.includes('esic')) {
        if (ctx.existingCoverage.includes('esic') || ctx.employeeMonthlyWageUnder21k === true) {
          satisfied.push('ESIC insured establishment / wage <= ₹21,000/month (₹25,000 PwD)');
          if (isDependantParent && ctx.parentMonthlyIncomeUnder9k === false) {
            outcome = OUTCOMES.DOES_NOT_MEET;
            whyApplies = 'ESIC covers dependent parents only if their combined monthly income is <= ₹9,000/month.';
            exclusions.push('Parent monthly income exceeds ₹9,000/month.');
            break;
          }
          if (isDependantParent && ctx.parentMonthlyIncomeUnder9k === null) {
            missing.push('Whether dependent parents’ monthly income is <= ₹9,000/month');
          }
          outcome = missing.length === 0 ? OUTCOMES.POTENTIALLY_ELIGIBLE : OUTCOMES.POSSIBLY_ELIGIBLE;
          whyApplies =
            'Provides unlimited medical care via ESIC hospitals and tie-up hospitals; no upper age cap for dependent parents; coexists with AB PM-JAY 70+.';
          priorityScore += 88;
        } else if (ctx.employeeMonthlyWageUnder21k === false && !ctx.disabilityDisclosed) {
          outcome = OUTCOMES.DOES_NOT_MEET;
          whyApplies = 'ESIC entry wage ceiling is ₹21,000/month (₹25,000/month for Persons with Disabilities).';
          exclusions.push('Monthly gross wage above ₹21,000 entry limit.');
        } else {
          outcome = OUTCOMES.POSSIBLY_ELIGIBLE;
          whyApplies = 'Formal-sector workers earning <= ₹21,000/month (<= ₹25,000 PwD) in covered establishments qualify.';
          missing.push('Monthly gross wage <= ₹21,000 and employer ESIC contribution status');
          priorityScore += 65;
        }
      } else {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'Requires employment in an ESIC-covered formal establishment within wage limits.';
        exclusions.push('Not linked to an ESIC-insured worker.');
      }
      break;
    }

    case 'ap-wjhs': {
      if (ctx.employmentType === 'journalist' && (!ctx.state || isAP)) {
        satisfied.push('Working journalist context');
        outcome = OUTCOMES.OFFICIAL_VERIFICATION;
        whyApplies =
          'Provides cashless coverage for AP I&PR-accredited working journalists, spouse, dependent children, and dependent parents.';
        missing.push('Valid AP I&PR journalist accreditation & WJHS digital card');
        priorityScore += 89;
      } else {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'Restricted to working journalists accredited by the AP I&PR Department.';
        exclusions.push('Requires AP I&PR journalist accreditation.');
      }
      break;
    }

    case 'ap-cmrf': {
      if (ctx.state && ctx.state !== 'Andhra Pradesh') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'AP CMRF assists distressed residents of Andhra Pradesh.';
        exclusions.push('Requires AP residency.');
        break;
      }
      if ((ctx.employmentType === 'state_govt' || ctx.employmentType === 'central_govt') && ctx.employmentMode !== 'contractual') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'Regular Central/State Government employees and their dependants are excluded under AP CMRF guidelines.';
        exclusions.push('Excludes regular government employees.');
        break;
      }
      if (ctx.rationCard === 'white_rice' || ctx.rationCard === 'aay' || ctx.incomeTier === 'bpl_low' || ctx.incomeTier === 'under_5lakh') {
        satisfied.push('BPL / Rice Card / low-income distressed family profile');
        outcome = OUTCOMES.OFFICIAL_VERIFICATION;
        whyApplies =
          'Provides discretionary Letter of Credit (LOC) before treatment or post-treatment reimbursement for uncovered expenses in major illnesses.';
        priorityScore += 62;
      } else {
        outcome = OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies = 'May offer discretionary relief for major medical distress with an official Income Certificate / Rice Card.';
        missing.push('AP Rice Card or official Income Certificate');
        priorityScore += 32;
      }
      break;
    }

    case 'mohfw-ran': {
      if (ctx.employmentType === 'state_govt' || ctx.employmentType === 'central_govt' || ctx.employmentType === 'psu') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'MoHFW Rashtriya Arogya Nidhi excludes Government and PSU employees.';
        exclusions.push('Govt/PSU employee exclusion.');
        break;
      }
      if (ctx.hospitalType === 'private_empaneled' || ctx.hospitalType === 'private_non_empaneled') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'RAN grants apply strictly to treatment at Government Hospitals / Institutes of National Importance, not private hospitals.';
        exclusions.push('Private hospital treatment is excluded.');
        break;
      }
      if ((ctx.rationCard === 'aay' || ctx.incomeTier === 'bpl_low') && ctx.hospitalType === 'government') {
        satisfied.push('BPL/AAY profile + Government Hospital');
        outcome = OUTCOMES.POTENTIALLY_ELIGIBLE;
        whyApplies = 'Up to ₹15 lakh one-time grant for life-threatening diseases treated at Government super-specialty hospitals.';
        priorityScore += 74;
      } else {
        outcome = OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies = 'Covers BPL/AAY/PM-JAY patients strictly at Government hospitals for major life-threatening illnesses.';
        if (!ctx.hospitalType) missing.push('Whether treatment is at a Government super-specialty hospital');
        if (!ctx.incomeTier) missing.push('BPL / AAY / Tehsildar-certified income status');
        priorityScore += 38;
      }
      break;
    }

    case 'mohfw-hmdg': {
      if (ctx.employmentType === 'state_govt' || ctx.employmentType === 'central_govt' || ctx.employmentType === 'psu') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'HMDG excludes Central/State Government and PSU employees.';
        exclusions.push('Govt/PSU exclusion.');
        break;
      }
      if (ctx.hospitalType && ctx.hospitalType !== 'government') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'HMDG covers treatment strictly in Government hospitals.';
        exclusions.push('Private hospital treatment excluded.');
        break;
      }
      if (ctx.incomeTier === 'bpl_low') {
        satisfied.push('Low-income / indigent criteria');
        outcome = OUTCOMES.OFFICIAL_VERIFICATION;
        whyApplies = 'Offers up to ₹1,25,000 partial relief for families earning <= ₹1,25,000/year at Government hospitals.';
        missing.push('Original Income Certificate showing annual family income <= ₹1,25,000');
        priorityScore += 42;
      } else {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'Requires annual family income strictly <= ₹1,25,000 and treatment in a Government hospital.';
        exclusions.push('Annual income cap is ₹1,25,000.');
      }
      break;
    }

    case 'pmnrf': {
      if (ctx.employmentType === 'state_govt' || ctx.employmentType === 'central_govt' || ctx.employmentType === 'psu') {
        outcome = OUTCOMES.DOES_NOT_MEET;
        whyApplies = 'PMNRF generally excludes Central/State Government, Local Body, and PSU employees.';
        exclusions.push('Government/PSU employee exclusion.');
        break;
      }
      if (ctx.incomeTier === 'bpl_low' || ctx.rationCard === 'white_rice' || ctx.rationCard === 'aay') {
        outcome = OUTCOMES.OFFICIAL_VERIFICATION;
        whyApplies = 'Discretionary PMO partial grant for indigent patients at Government or PMNRF-empaneled hospitals prior to final settlement (no post-payment reimbursement).';
        missing.push('Original medical estimate & District Revenue Income Certificate (for pmnrf.gov.in application)');
        priorityScore += 40;
      } else {
        outcome = OUTCOMES.POSSIBLY_ELIGIBLE;
        whyApplies = 'Need-based discretionary support for indigent families facing major surgical/critical care costs.';
        missing.push('District Revenue Income Certificate and PMNRF-empaneled/Govt hospital estimate');
        priorityScore += 22;
      }
      break;
    }

    default:
      break;
  }

  return {
    schemeId: scheme.id,
    officialName: scheme.officialName,
    teluguName: scheme.teluguName,
    jurisdiction: scheme.jurisdiction,
    operationalStatus: scheme.operationalStatus,
    coverageLimits: scheme.coverageLimits,
    outcome,
    whyApplies,
    satisfiedConditions: satisfied,
    missingInformation: missing,
    potentialExclusions: exclusions,
    requiredDocuments: scheme.requiredDocuments,
    nextAction: scheme.applicationProcedure,
    officialSourceUrls: scheme.officialSourceUrls,
    lastVerifiedDate: scheme.lastVerifiedDate,
    governmentOrderRef: scheme.governmentOrderRef,
    unresolvedNotes: scheme.unresolvedNotes,
    priorityScore,
  };
}

/**
 * Evaluates all verified schemes against user context, computes overlapping benefit notes,
 * and identifies the single highest-value missing detail to ask next.
 */
export function assessEligibility(ctx) {
  const { schemes, schemaVersion, lastReviewed } = getKnowledgeData();
  const assessments = schemes.map((s) => assessSingleScheme(s, ctx));

  assessments.sort((a, b) => b.priorityScore - a.priorityScore);

  const overlappingGuidance = [];
  if (ctx.patientAge !== null && ctx.patientAge >= 70) {
    if (ctx.existingCoverage.includes('cghs') || ctx.existingCoverage.includes('echs') || ctx.employmentType === 'central_govt' || ctx.employmentType === 'defence_ex_serviceman') {
      overlappingGuidance.push(
        'Important Overlap Rule: Seniors aged 70+ already on CGHS/ECHS cannot draw AB PM-JAY Vay Vandana simultaneously — a one-time choice between schemes is required.'
      );
    } else if (ctx.existingCoverage.includes('private') || ctx.existingCoverage.includes('esic') || ctx.employmentType === 'private_formal') {
      overlappingGuidance.push(
        'Important Overlap Rule: Seniors aged 70+ holding private health insurance or ESIC remain concurrently eligible for AB PM-JAY Vay Vandana (without combining/summing statutory caps).'
      );
    }
  }
  if (ctx.bimaContext === 'life' || ctx.bimaContext === 'accident') {
    overlappingGuidance.push(
      'Bima Clarification: Life insurance (e.g., LIC/PMJJBY) and personal accident policies (e.g., PMSBY) do NOT pay regular illness hospitalization bills; evaluate health schemes separately.'
    );
  }

  // Dynamically identify the single most impactful missing question (avoiding already answered fields)
  let nextQuestion = null;
  const lang = ctx.language === 'en' ? 'en' : 'te';

  if (ctx.patientAge === null) {
    nextQuestion = {
      field: 'patientAge',
      te: 'రోగి వయస్సు ఎంత? (70 సంవత్సరాలు లేదా అంతకంటే ఎక్కువైతే ప్రత్యేక ఆయుష్మాన్ వయ వందన పథకం వర్తిస్తుంది)',
      en: "What is the patient's age? (If 70 or above, universal Ayushman Vay Vandana rules apply.)",
    };
  } else if (!ctx.state) {
    nextQuestion = {
      field: 'state',
      te: 'మీరు ఏ రాష్ట్రం మరియు జిల్లాలో నివసిస్తున్నారు? (ఉదాహరణకు: ఆంధ్రప్రదేశ్ — చిత్తూరు జిల్లా)',
      en: 'Which state and district does the patient reside in? (For example, Andhra Pradesh — Guntur)',
    };
  } else if (!ctx.employmentType && (ctx.patientAge < 70 || ctx.state === 'Andhra Pradesh')) {
    nextQuestion = {
      field: 'employmentType',
      te: 'కుటుంబంలో ఎవరైనా రాష్ట్ర/కేంద్ర ప్రభుత్వ ఉద్యోగి, పెన్షనర్, ESIC కార్మికులు, లేదా కాంట్రాక్ట్ ఉద్యోగాలలో ఉన్నారా?',
      en: 'Is anyone in the household a State/Central Government employee, pensioner, defence ex-serviceman, ESIC-covered worker, or contractual staff?',
    };
  } else if (
    (ctx.employmentType === 'state_govt' || ctx.employmentType === 'central_govt' || ctx.employmentType === 'defence_ex_serviceman') &&
    (ctx.patientRelationship === 'father' || ctx.patientRelationship === 'mother' || ctx.patientRelationship === 'parent') &&
    ctx.parentMonthlyIncomeUnder9k === null &&
    (ctx.employmentType === 'central_govt' || ctx.employmentType === 'defence_ex_serviceman')
  ) {
    nextQuestion = {
      field: 'parentMonthlyIncomeUnder9k',
      te: 'తల్లిదండ్రుల నెలవారీ ఆదాయం (పెన్షన్/ఇతర ఆదాయాలతో సహా) ₹9,000 + DR లోపు ఉందా మరియు వారు ఉద్యోగితో నివసిస్తున్నారా?',
      en: "Is the dependent parent's combined monthly income <= ₹9,000 + Dearness Relief and do they normally reside with the employee/pensioner?",
    };
  } else if (
    !ctx.rationCard &&
    !ctx.incomeTier &&
    ctx.employmentType !== 'state_govt' &&
    ctx.employmentType !== 'central_govt' &&
    ctx.patientAge < 70
  ) {
    nextQuestion = {
      field: 'rationCard',
      te: 'మీ కుటుంబానికి వైట్ రేషన్ కార్డు / రైస్ కార్డు ఉందా, లేదా వార్షిక ఆదాయం ₹5 లక్షల లోపు ఉందా?',
      en: 'Does the household hold a White Ration / Rice Card, or is total annual family income up to ₹5 lakh?',
    };
  } else if (ctx.existingCoverage.length === 0) {
    nextQuestion = {
      field: 'existingCoverage',
      te: 'ప్రస్తుతం ఏదైనా ఆరోగ్య బీమా (EHS, CGHS, ESIC, ఆరోగ్యశ్రీ, లేదా ప్రైవేట్ పాలసీ) ఉందా?',
      en: 'Does the patient currently have any active health coverage (EHS, CGHS, ESIC, NTR Vaidya Seva, or private policy)?',
    };
  }

  return {
    schemaVersion,
    lastReviewed,
    assessments,
    topRelevant: assessments.filter(
      (a) =>
        a.outcome === OUTCOMES.POTENTIALLY_ELIGIBLE ||
        a.outcome === OUTCOMES.OFFICIAL_VERIFICATION ||
        (a.outcome === OUTCOMES.POSSIBLY_ELIGIBLE && a.priorityScore >= 35)
    ),
    notMeetingRequirements: assessments.filter((a) => a.outcome === OUTCOMES.DOES_NOT_MEET),
    overlappingGuidance,
    nextQuestion: nextQuestion ? { field: nextQuestion.field, prompt: nextQuestion[lang] } : null,
  };
}
