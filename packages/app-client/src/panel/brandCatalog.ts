import type { SwitchgearBrand } from '@cad/shared-schemas';

export interface BrandProfile {
  id: SwitchgearBrand;
  name: string;
  shortName: string;
  accentColor: string;
  mcbBody: string;
  contactorBody: string;
  textOnAccent: string;
  rotaryQm: boolean;
  series: {
    mcb: string;
    rcd: string;
    qm: string;
    contactor: string;
    thermal: string;
    timer: string;
    pilot: string;
    button: string;
    trafo: string;
    ti: string;
  };
}

export const BRAND_PROFILES: Record<SwitchgearBrand, BrandProfile> = {
  schneider: {
    id: 'schneider',
    name: 'Schneider Electric',
    shortName: 'Schneider',
    accentColor: '#009530',
    mcbBody: '#f8fafc',
    contactorBody: '#1e293b',
    textOnAccent: '#ffffff',
    rotaryQm: false,
    series: {
      mcb: 'Acti9 iC60N',
      rcd: 'Acti9 iID',
      qm: 'GV2ME',
      contactor: 'TeSys LC1D',
      thermal: 'TeSys LRD',
      timer: 'Zelio RE17',
      pilot: 'XB4BVB',
      button: 'XB4B',
      trafo: 'Phaseo ABT7',
      ti: 'METSECT5',
    },
  },
  abb: {
    id: 'abb',
    name: 'ABB',
    shortName: 'ABB',
    accentColor: '#dc2626',
    mcbBody: '#f1f5f9',
    contactorBody: '#334155',
    textOnAccent: '#ffffff',
    rotaryQm: true,
    series: {
      mcb: 'S200 C',
      rcd: 'F200 A',
      qm: 'MS132',
      contactor: 'AF16-30',
      thermal: 'TF42',
      timer: 'CT-ERE',
      pilot: 'CL-100',
      button: 'CP1-10',
      trafo: 'TM-C',
      ti: 'CT-PRO',
    },
  },
  siemens: {
    id: 'siemens',
    name: 'Siemens',
    shortName: 'SIEMENS',
    accentColor: '#009999',
    mcbBody: '#e2e8f0',
    contactorBody: '#334155',
    textOnAccent: '#ffffff',
    rotaryQm: true,
    series: {
      mcb: '5SY6',
      rcd: '5SV3',
      qm: '3RV20',
      contactor: 'SIRIUS 3RT2',
      thermal: '3RU21',
      timer: '3RP25',
      pilot: '3SU11',
      button: '3SU10',
      trafo: '4AM',
      ti: '4NC51',
    },
  },
  weg: {
    id: 'weg',
    name: 'WEG',
    shortName: 'WEG',
    accentColor: '#00579d',
    mcbBody: '#f8fafc',
    contactorBody: '#0f172a',
    textOnAccent: '#ffffff',
    rotaryQm: true,
    series: {
      mcb: 'MDW-C',
      rcd: 'RDW',
      qm: 'MPW18',
      contactor: 'CWB18',
      thermal: 'RW27',
      timer: 'RTW',
      pilot: 'CSW-B',
      button: 'CSW',
      trafo: 'TCM',
      ti: 'TCW',
    },
  },
  chint: {
    id: 'chint',
    name: 'CHINT',
    shortName: 'CHINT',
    accentColor: '#1d4ed8',
    mcbBody: '#ffffff',
    contactorBody: '#f1f5f9',
    textOnAccent: '#ffffff',
    rotaryQm: false,
    series: {
      mcb: 'NB1-63',
      rcd: 'NL1',
      qm: 'NS2-25',
      contactor: 'NXC-18',
      thermal: 'NXR-25',
      timer: 'JSZ3',
      pilot: 'ND16',
      button: 'NP2',
      trafo: 'NDK',
      ti: 'BH-0.66',
    },
  },
};

export const SWITCHGEAR_BRAND_LIST: BrandProfile[] = [
  BRAND_PROFILES.schneider,
  BRAND_PROFILES.abb,
  BRAND_PROFILES.siemens,
  BRAND_PROFILES.weg,
  BRAND_PROFILES.chint,
];

export function getBrandProfile(brand?: SwitchgearBrand): BrandProfile {
  return BRAND_PROFILES[brand || 'schneider'] || BRAND_PROFILES.schneider;
}

export function getBrandSeriesModel(brand: SwitchgearBrand | undefined, category: string, amps?: number): string {
  const prof = getBrandProfile(brand);
  const s = prof.series;
  const ampSuffix = amps ? `${amps}A` : '';
  if (category === 'motor_breaker_qm') return `${s.qm}${ampSuffix ? `-${amps}` : ''}`;
  if (category.startsWith('rcd_')) return s.rcd;
  if (category.startsWith('mcb_') || category === 'breaker') return `${s.mcb}${amps ? ` ${amps}A` : ''}`;
  if (category.includes('contactor')) return `${s.contactor}`;
  if (category === 'thermal_relay') return s.thermal;
  if (category.startsWith('timer') || category === 'auxiliary_relay') return s.timer;
  if (category === 'pilot_light') return s.pilot;
  if (category.startsWith('pushbutton') || category === 'emergency_stop' || category === 'selector_switch') return s.button;
  if (category === 'control_transformer') return s.trafo;
  if (category === 'panel_meter') return s.ti;
  return prof.shortName;
}
