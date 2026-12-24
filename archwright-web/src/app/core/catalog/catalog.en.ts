export interface EnglishStyle {
  readonly label: string;
  readonly description: string;
  readonly modulesLabel: string;
}

export interface EnglishDependency {
  readonly label: string;
  readonly description: string;
}

export const EN_STYLES: Readonly<Record<string, EnglishStyle>> = {
  HEXAGONAL_MODULAR: {
    label: 'Modular hexagonal',
    description:
      'Modular monolith. Each module has its own domain, application and adapter, with a shared kernel and a bootstrap.',
    modulesLabel: 'Modules',
  },
  HEXAGONAL_LAYERED: {
    label: 'Layered hexagonal',
    description: 'A single hexagonal in three layers: domain, application and infrastructure.',
    modulesLabel: 'Aggregates',
  },
};

export const EN_KITS: Readonly<Record<string, string>> = {
  BASIC: 'Basic',
  NONE: 'None',
};

export const EN_DEPENDENCIES: Readonly<Record<string, EnglishDependency>> = {
  web: { label: 'Spring Web', description: 'REST API with Spring MVC and Tomcat.' },
  validation: { label: 'Validation', description: 'Bean Validation with Hibernate Validator.' },
  springdoc: { label: 'SpringDoc OpenAPI', description: 'OpenAPI documentation and Swagger UI.' },
  security: { label: 'Spring Security', description: 'Authentication and authorization.' },
  jpa: { label: 'JPA + PostgreSQL', description: 'Spring Data JPA with the PostgreSQL driver.' },
  flyway: { label: 'Flyway', description: 'Versioned database migrations.' },
  actuator: { label: 'Actuator', description: 'Health checks and operational metrics.' },
  'logs-json': {
    label: 'JSON logs + tracing',
    description:
      'JSON logs with traceId and spanId on every line (Micrometer Tracing; Sleuth on Boot 2.7).',
  },
  lombok: { label: 'Lombok', description: 'Cuts boilerplate code with annotations.' },
};

export const EN_GROUPS: Readonly<Record<string, string>> = {
  Web: 'Web',
  Segurança: 'Security',
  Dados: 'Data',
  Operação: 'Operations',
  Desenvolvimento: 'Development',
};

export const EN_EXTRAS: Readonly<Record<string, string>> = {
  'docker-compose': 'docker-compose.yml with PostgreSQL',
  'github-actions': 'GitHub Actions (CI)',
};

export const EN_RULES: Readonly<Record<string, string>> = {
  'FF-ADP-01': 'Inbound adapters do not depend on outbound adapters.',
  'FF-ADP-02': 'Controllers only in adapter.in.',
  'FF-ADP-03': 'Controllers talk to port.in, not to use cases or repositories.',
  'FF-COD-01': 'No @Autowired on fields; use constructor injection.',
  'FF-COD-02': 'Domain and application have no @Service, @Component or @Repository.',
  'FF-COD-03': 'No use of System.out or System.err.',
  'FF-DOM-01': 'The domain does not depend on Spring, JPA, Hibernate, Lombok or Jackson.',
  'FF-LAY-01': 'Dependencies only point adapter/infrastructure → application → domain.',
  'FF-LAY-02': 'No cycles between top-level packages.',
  'FF-MOD-01': 'A module only uses application.port.in and domain of another module.',
  'FF-MOD-02': 'The shared kernel does not depend on any module.',
  'FF-MOD-03': 'No cycles between modules.',
  'FF-PER-01': '@Entity only in the persistence entities package.',
  'FF-PER-02': 'Spring Data repositories only in the persistence jpa package.',
  'FF-PRT-01': 'Types directly in port.in and port.out are interfaces.',
  'FF-PRT-02': 'Only use cases implement inbound ports.',
};
