'use strict';

/** Job catalog. Salaries are per work shift and grow with the job level. */
const JOBS = [
  { id: 'barista', ar: 'باريستا', en: 'Barista', salary: 120, cooldown: 3600, xp: 20, levels: [0, 100, 300, 600] },
  { id: 'developer', ar: 'مطور', en: 'Developer', salary: 260, cooldown: 3600, xp: 30, levels: [0, 150, 450, 900] },
  { id: 'trader', ar: 'تاجر', en: 'Trader', salary: 340, cooldown: 3600, xp: 40, levels: [0, 200, 600, 1200] },
  { id: 'banker', ar: 'مدير بنك', en: 'Bank Manager', salary: 500, cooldown: 3600, xp: 50, levels: [0, 300, 900, 1800] },
  { id: 'ceo', ar: 'رئيس تنفيذي', en: 'CEO', salary: 750, cooldown: 3600, xp: 60, levels: [0, 500, 1500, 3000], requiresLevel: 5 },
];

const getJob = (id) => JOBS.find((job) => job.id === String(id ?? '').toLowerCase()) ?? null;
const levelFor = (job, xp) => Math.max(1, job.levels.filter((threshold) => xp >= threshold).length);
const salaryFor = (job, level) => Math.round(job.salary * (1 + 0.25 * (level - 1)));

module.exports = { JOBS, getJob, levelFor, salaryFor };
