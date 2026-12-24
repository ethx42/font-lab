import { FAMILIES, holds } from './fidelity.fixture'

holds(FAMILIES.filter((s) => s.use === 'texto'))
