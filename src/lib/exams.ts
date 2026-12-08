import type { Blueprint } from '../types'

/**
 * Public exam blueprints, rounded to whole percentages.
 * They are a starting structure, not an official statement: every provider
 * publishes its own weighting and the student can edit any of these in Topics.
 */
export const BLUEPRINTS: Blueprint[] = [
  {
    id: 'nclex-rn',
    name: 'NCLEX-RN',
    short: 'RN',
    note: 'The eight client-needs categories, weighted the way the NCLEX-RN test plan weights them.',
    topics: [
      { name: 'Management of care', weight: 18 },
      { name: 'Safety and infection control', weight: 11 },
      { name: 'Health promotion', weight: 9 },
      { name: 'Psychosocial integrity', weight: 9 },
      { name: 'Basic care and comfort', weight: 9 },
      { name: 'Pharmacology', weight: 16 },
      { name: 'Reduction of risk', weight: 12 },
      { name: 'Physiological adaptation', weight: 16 },
    ],
  },
  {
    id: 'real-estate-national',
    name: 'Real estate licence',
    short: 'RE',
    note: 'The national portion of a state salesperson exam. State law is added on top in most states.',
    topics: [
      { name: 'Agency and contracts', weight: 18 },
      { name: 'Property ownership and land use', weight: 14 },
      { name: 'Financing', weight: 14 },
      { name: 'Valuation and appraisal', weight: 12 },
      { name: 'Real estate maths', weight: 10 },
      { name: 'Transfer of title', weight: 12 },
      { name: 'Fair housing and ethics', weight: 10 },
      { name: 'Practice exam sets', weight: 10 },
    ],
  },
  {
    id: 'insurance-pc',
    name: 'Insurance: property and casualty',
    short: 'P&C',
    note: 'The licensing exam most states give for property and casualty producers.',
    topics: [
      { name: 'Insurance principles', weight: 12 },
      { name: 'Policy provisions', weight: 14 },
      { name: 'Homeowners', weight: 16 },
      { name: 'Personal auto', weight: 16 },
      { name: 'Commercial lines', weight: 16 },
      { name: 'Liability', weight: 12 },
      { name: 'State regulation and ethics', weight: 14 },
    ],
  },
  {
    id: 'comptia-a-plus',
    name: 'CompTIA A+',
    short: 'A+',
    note: 'Core 1 and Core 2 domains, condensed into one set for a single study plan.',
    topics: [
      { name: 'Mobile devices', weight: 10 },
      { name: 'Networking', weight: 18 },
      { name: 'Hardware', weight: 18 },
      { name: 'Virtualisation and cloud', weight: 9 },
      { name: 'Operating systems', weight: 15 },
      { name: 'Security', weight: 15 },
      { name: 'Troubleshooting', weight: 15 },
    ],
  },
  {
    id: 'custom',
    name: 'Another exam',
    short: 'Custom',
    note: 'Start with six empty topics and set the weights yourself in Topics.',
    topics: [
      { name: 'Topic 1', weight: 20 },
      { name: 'Topic 2', weight: 20 },
      { name: 'Topic 3', weight: 15 },
      { name: 'Topic 4', weight: 15 },
      { name: 'Topic 5', weight: 15 },
      { name: 'Topic 6', weight: 15 },
    ],
  },
]

export function getBlueprint(id: string): Blueprint {
  return BLUEPRINTS.find((b) => b.id === id) ?? BLUEPRINTS[0]
}

export const DEFAULT_SOURCES = ['UWorld', 'Archer', 'Kaplan', 'Textbook']
