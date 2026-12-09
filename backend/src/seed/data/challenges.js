// Fictional, illustrative challenge definitions. Methodology references are
// left blank for an administrator to add after review against an approved methodology.

const period = [
  { key: 'reportingPeriod', label: 'Reporting period', unit: 'dates', phase: 'BASELINE' },
  { key: 'reportingPeriod', label: 'Reporting period', unit: 'dates', phase: 'CURRENT' },
];

// Expands each [key, label, unit] into a BASELINE and a CURRENT field.
const measure = (...specs) => [
  ...period,
  ...specs.flatMap(([key, label, unit]) => [
    { key, label, unit, phase: 'BASELINE' },
    { key, label, unit, phase: 'CURRENT' },
  ]),
];

const MANUFACTURING = ['SUGAR_MANUFACTURING', 'FOUNDRY', 'RICE_MILL', 'GENERAL_MANUFACTURING'];

export const CHALLENGES = [
  {
    code: 'EE-001',
    title: 'Electricity Consumption Reduction',
    description:
      'Reduce electricity used per unit of production through load scheduling, idle-equipment shutdown, and operational controls across plant-wide electrical loads.',
    objective: 'Lower electricity intensity (kWh per unit of production) against the baseline period.',
    category: 'ENERGY_EFFICIENCY',
    applicableSectors: MANUFACTURING,
    difficulty: 'MEDIUM',
    expectedDurationDays: 90,
    implementationSteps: [
      'Record baseline electricity consumption and production for a comparable period.',
      'Introduce load scheduling and idle-equipment shutdown procedures.',
      'Record current-period data over a comparable duration.',
    ],
    requiredMeasurements: measure(
      ['electricityKwh', 'Electricity consumption', 'kWh'],
      ['productionQuantity', 'Production quantity', 'tonnes']
    ),
    requiredDocuments: ['Electricity bills for each period', 'Production reports for each period'],
    evaluationCriteria: [
      'Electricity data is supported by utility bills or meter readings.',
      'Production data is supported by production records.',
    ],
    isActive: true,
  },
  {
    code: 'EE-002',
    title: 'Boiler Efficiency Improvement',
    description:
      'Improve steam generation efficiency through combustion tuning, insulation repair, and blowdown control.',
    objective: 'Reduce fuel consumption per tonne of steam produced.',
    category: 'ENERGY_EFFICIENCY',
    applicableSectors: ['SUGAR_MANUFACTURING', 'RICE_MILL', 'GENERAL_MANUFACTURING'],
    difficulty: 'HARD',
    expectedDurationDays: 180,
    implementationSteps: [
      'Commission a boiler efficiency test and record the results.',
      'Implement combustion and insulation improvements, then log the changes.',
    ],
    requiredMeasurements: measure(
      ['fuelConsumption', 'Fuel consumption', 'tonnes'],
      ['steamOutput', 'Steam output', 'tonnes']
    ),
    requiredDocuments: ['Boiler efficiency test report', 'Fuel purchase records', 'Steam logs'],
    evaluationCriteria: [
      'Efficiency test results are signed by a qualified person.',
      'Fuel and steam data are consistent across periods.',
    ],
    isActive: true,
  },
  {
    code: 'EE-003',
    title: 'Furnace Efficiency Improvement',
    description:
      'Improve melting furnace performance through burner tuning, refractory repair, and charge preheating.',
    objective: 'Reduce fuel consumption per tonne of molten metal produced.',
    category: 'ENERGY_EFFICIENCY',
    applicableSectors: ['FOUNDRY'],
    difficulty: 'HARD',
    expectedDurationDays: 180,
    implementationSteps: [
      'Record baseline furnace fuel use and molten metal output.',
      'Implement burner tuning and refractory repair, then record current data.',
    ],
    requiredMeasurements: measure(
      ['fuelConsumption', 'Fuel consumption', 'tonnes'],
      ['moltenMetalOutput', 'Molten metal output', 'tonnes']
    ),
    requiredDocuments: ['Furnace maintenance log', 'Fuel purchase records', 'Production reports'],
    evaluationCriteria: [
      'Maintenance records show the claimed improvements were carried out.',
      'Fuel and output data cover comparable periods.',
    ],
    isActive: true,
  },
  {
    code: 'EE-004',
    title: 'Waste Heat Recovery',
    description:
      'Capture heat from exhaust gases or process streams and reuse it in preheating or process heating.',
    objective: 'Recover waste heat and reduce primary fuel consumption.',
    category: 'ENERGY_EFFICIENCY',
    applicableSectors: ['SUGAR_MANUFACTURING', 'FOUNDRY', 'GENERAL_MANUFACTURING'],
    difficulty: 'HARD',
    expectedDurationDays: 240,
    implementationSteps: [
      'Survey exhaust and process streams to identify recoverable heat.',
      'Install recovery equipment and log recovered heat over the reporting period.',
    ],
    requiredMeasurements: measure(
      ['recoveredHeat', 'Recovered heat', 'GJ'],
      ['fuelConsumption', 'Primary fuel consumption', 'tonnes']
    ),
    requiredDocuments: ['Heat audit report', 'Equipment installation records', 'Fuel records'],
    evaluationCriteria: [
      'Heat recovery figures are backed by metered data or an engineering calculation.',
      'Installation is documented with dated evidence.',
    ],
    isActive: true,
  },
  {
    code: 'EE-005',
    title: 'Dryer Efficiency Optimization',
    description:
      'Improve grain dryer performance through moisture-sensor calibration, airflow tuning, and insulation.',
    objective: 'Reduce fuel consumption per tonne of paddy processed.',
    category: 'ENERGY_EFFICIENCY',
    applicableSectors: ['RICE_MILL'],
    difficulty: 'MEDIUM',
    expectedDurationDays: 120,
    implementationSteps: [
      'Calibrate moisture sensors and record baseline dryer fuel use.',
      'Adjust airflow and insulation, then record current-period data.',
    ],
    requiredMeasurements: measure(
      ['fuelConsumption', 'Dryer fuel consumption', 'tonnes'],
      ['paddyProcessed', 'Paddy processed', 'tonnes']
    ),
    requiredDocuments: ['Calibration certificate', 'Fuel records', 'Milling logs'],
    evaluationCriteria: [
      'Calibration is documented before the current period.',
      'Paddy throughput is supported by milling records.',
    ],
    isActive: true,
  },
  {
    code: 'EE-006',
    title: 'Motor and Pump Efficiency Upgrade',
    description:
      'Replace or retrofit older motors and pumps with higher-efficiency units, or fit variable-speed drives.',
    objective: 'Reduce electricity consumption per unit of production through motor and pump upgrades.',
    category: 'ENERGY_EFFICIENCY',
    applicableSectors: MANUFACTURING,
    difficulty: 'MEDIUM',
    expectedDurationDays: 150,
    implementationSteps: [
      'List motors and pumps above the agreed rating and record their nameplate data.',
      'Install upgraded units and record consumption for the current period.',
    ],
    requiredMeasurements: measure(
      ['electricityKwh', 'Electricity consumption', 'kWh'],
      ['productionQuantity', 'Production quantity', 'tonnes']
    ),
    requiredDocuments: ['Motor nameplate schedule', 'Purchase invoices', 'Electricity bills'],
    evaluationCriteria: [
      'Installed equipment matches the purchase invoices and nameplate schedule.',
      'Consumption data is supported by bills or meter readings.',
    ],
    isActive: true,
  },
  {
    code: 'EE-007',
    title: 'Compressed Air Leak Reduction',
    description:
      'Survey the compressed air network, repair leaks, and reduce unnecessary air use.',
    objective: 'Reduce compressor electricity consumption by eliminating leaks.',
    category: 'ENERGY_EFFICIENCY',
    applicableSectors: MANUFACTURING,
    difficulty: 'EASY',
    expectedDurationDays: 30,
    implementationSteps: [
      'Run an ultrasonic leak survey and record the leak log.',
      'Repair leaks and record compressor consumption for the current period.',
    ],
    requiredMeasurements: measure(
      ['compressorElectricityKwh', 'Compressor electricity consumption', 'kWh'],
      ['productionQuantity', 'Production quantity', 'tonnes']
    ),
    requiredDocuments: ['Leak survey report', 'Repair records', 'Compressor electricity data'],
    evaluationCriteria: [
      'Leak survey and repairs are dated and linked to the reduction claimed.',
      'Compressor data is taken from a meter or sub-meter.',
    ],
    isActive: true,
  },
  {
    code: 'RE-001',
    title: 'Rooftop Solar Adoption',
    description:
      'Install rooftop solar capacity to supply part of the facility\'s electricity demand.',
    objective: 'Displace grid electricity with metered on-site solar generation.',
    category: 'RENEWABLE_ENERGY',
    applicableSectors: MANUFACTURING,
    difficulty: 'MEDIUM',
    expectedDurationDays: 120,
    implementationSteps: [
      'Install rooftop solar and register the system capacity.',
      'Record solar generation and grid import for the reporting period.',
    ],
    requiredMeasurements: measure(
      ['solarGenerationKwh', 'Solar generation', 'kWh'],
      ['gridImportKwh', 'Grid import', 'kWh']
    ),
    requiredDocuments: ['Installation certificate', 'Inverter generation logs', 'Electricity bills'],
    evaluationCriteria: [
      'Generation data comes from inverter logs or a meter.',
      'Grid import is supported by utility bills.',
    ],
    isActive: true,
  },
  {
    code: 'RE-002',
    title: 'Eligible Biomass Fuel Substitution',
    description:
      'Replace part of fossil fuel use with eligible biomass fuel in boilers or dryers.',
    objective: 'Reduce fossil fuel consumption through eligible biomass substitution.',
    category: 'RENEWABLE_ENERGY',
    applicableSectors: ['SUGAR_MANUFACTURING', 'RICE_MILL', 'BIOMASS_BIOCHAR'],
    difficulty: 'HARD',
    expectedDurationDays: 180,
    implementationSteps: [
      'Document the biomass source and its eligibility under the applicable methodology.',
      'Record biomass and fossil fuel consumption for each period.',
    ],
    requiredMeasurements: measure(
      ['biomassConsumption', 'Biomass consumption', 'tonnes'],
      ['fossilFuelConsumption', 'Fossil fuel consumption', 'tonnes']
    ),
    requiredDocuments: ['Biomass supply invoices', 'Fuel records', 'Source eligibility declaration'],
    evaluationCriteria: [
      'Biomass source documentation supports eligibility.',
      'Fuel quantities reconcile with purchase records.',
    ],
    isActive: true,
  },
  {
    code: 'RE-003',
    title: 'Bagasse Utilization Optimization',
    description:
      'Improve the use of bagasse in co-generation to reduce purchased fuel and grid electricity.',
    objective: 'Increase the share of produced bagasse used for on-site energy.',
    category: 'RENEWABLE_ENERGY',
    applicableSectors: ['SUGAR_MANUFACTURING'],
    difficulty: 'HARD',
    expectedDurationDays: 180,
    implementationSteps: [
      'Record bagasse produced and used for each period.',
      'Implement handling improvements and log the changes.',
    ],
    requiredMeasurements: measure(
      ['bagasseProduced', 'Bagasse produced', 'tonnes'],
      ['bagasseUsed', 'Bagasse used for energy', 'tonnes']
    ),
    requiredDocuments: ['Crushing records', 'Bagasse use logs', 'Co-generation output records'],
    evaluationCriteria: [
      'Production and use records reconcile.',
      'Co-generation output is supported by meter data.',
    ],
    isActive: true,
  },
  {
    code: 'AG-001',
    title: 'Agricultural Biomass Management',
    description:
      'Collect and manage eligible agricultural residues so they are used rather than burned in the field.',
    objective: 'Increase the share of agricultural biomass collected and used.',
    category: 'AGRICULTURE',
    applicableSectors: ['AGRICULTURE', 'BIOMASS_BIOCHAR'],
    difficulty: 'MEDIUM',
    expectedDurationDays: 150,
    implementationSteps: [
      'Register the collection area and record residue volumes.',
      'Record collected and used biomass for the current period.',
    ],
    requiredMeasurements: measure(
      ['biomassCollected', 'Biomass collected', 'tonnes'],
      ['biomassUsed', 'Biomass used', 'tonnes']
    ),
    requiredDocuments: ['Land or cultivation records', 'Collection logs', 'Buyer or user agreements'],
    evaluationCriteria: [
      'Collection records are tied to a identifiable area.',
      'Use records match the collection volumes.',
    ],
    isActive: true,
  },
  {
    code: 'AG-002',
    title: 'Eligible Biochar Production',
    description:
      'Convert eligible biomass feedstock into biochar under controlled pyrolysis conditions.',
    objective: 'Produce and document biochar from eligible feedstock.',
    category: 'AGRICULTURE',
    applicableSectors: ['AGRICULTURE', 'BIOMASS_BIOCHAR'],
    difficulty: 'HARD',
    expectedDurationDays: 240,
    implementationSteps: [
      'Record feedstock input and confirm its eligibility.',
      'Record biochar output and retain production batch records.',
    ],
    requiredMeasurements: measure(
      ['feedstockInput', 'Feedstock input', 'tonnes'],
      ['biocharOutput', 'Biochar output', 'tonnes']
    ),
    requiredDocuments: ['Feedstock source records', 'Batch production logs', 'Lab test results for biochar'],
    evaluationCriteria: [
      'Feedstock eligibility is documented.',
      'Output is consistent with input and batch records.',
    ],
    isActive: true,
  },
];