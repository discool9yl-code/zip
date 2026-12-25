'use strict';

/** Company types: foundation fee, minimum capital, hourly income and upgrade cost. */
const COMPANY_TYPES = {
  tech: { ar: 'تقنية', en: 'Technology', fee: 500, minCapital: 1000, income: 140, upgrade: 900 },
  trade: { ar: 'تجارة', en: 'Trading', fee: 400, minCapital: 800, income: 110, upgrade: 700 },
  restaurant: { ar: 'مطاعم', en: 'Restaurant', fee: 350, minCapital: 600, income: 90, upgrade: 550 },
  realestate: { ar: 'عقارات', en: 'Real Estate', fee: 700, minCapital: 1500, income: 170, upgrade: 1100 },
};

const getCompanyType = (id) => COMPANY_TYPES[String(id ?? '').toLowerCase()] ?? null;
const hourlyIncome = (company) => Math.round(getCompanyType(company.type).income * company.level);
const upgradeCost = (company) => Math.round(getCompanyType(company.type).upgrade * company.level);

module.exports = { COMPANY_TYPES, getCompanyType, hourlyIncome, upgradeCost };
