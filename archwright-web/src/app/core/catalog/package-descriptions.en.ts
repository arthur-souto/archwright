export const EN_PACKAGE_DESCRIPTIONS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  HEXAGONAL_MODULAR: {
    '': 'Root of the {artifactId} project.',
    architecture: 'Fitness functions: ArchUnit tests that enforce the architecture on every build.',
    bootstrap: 'Composition root: starts Spring and wires the modules. Holds no business rules.',
    shared: 'Shared kernel: every module depends on it and it depends on no module.',
    'shared.domain': 'Shared value objects and domain types. Plain Java, no framework.',
    'shared.domain.exceptions': 'Domain exceptions shared between modules.',
    'shared.application': 'Application contracts shared between modules.',
    'shared.application.port': 'Ports shared between modules.',
    'shared.application.port.out': 'Shared outbound ports, implemented by the adapters.',
    'shared.adapter': 'Adapters shared between modules.',
    'shared.adapter.in': 'Shared inbound adapters.',
    'shared.adapter.in.http': 'Shared HTTP infrastructure, such as error handling and filters.',
    'shared.adapter.logging': 'JSON logs: JsonLog writes objects as JSON. Outside the domain.',
    'shared.adapter.out': 'Shared outbound adapters.',
    'shared.adapter.out.persistence': 'Shared persistence infrastructure.',
    '{module}':
      '{displayName} module: a complete hexagon, with domain, application, adapter and config.',
    '{module}.domain':
      'Business rules and model of the {module} module. Plain Java, no Spring, JPA or Lombok.',
    '{module}.domain.exceptions': 'Domain exceptions of the {module} module.',
    '{module}.application': 'Use cases and ports of the {module} module.',
    '{module}.application.port': 'Ports of the {module} module.',
    '{module}.application.port.in':
      'Inbound ports (use cases and queries) exposed by the {module} module.',
    '{module}.application.port.in.command':
      'Commands received by the inbound ports of the {module} module.',
    '{module}.application.port.in.view':
      'Views returned by the inbound ports of the {module} module.',
    '{module}.application.port.out':
      'Outbound ports of the {module} module, implemented by the adapters.',
    '{module}.application.usecase': 'Implementation of the use cases of the {module} module.',
    '{module}.adapter': 'Adapters of the {module} module.',
    '{module}.adapter.in': 'Inbound adapters of the {module} module.',
    '{module}.adapter.in.http':
      'REST controllers of the {module} module. They talk to the inbound ports.',
    '{module}.adapter.in.http.request': 'HTTP request bodies of the {module} module.',
    '{module}.adapter.out': 'Outbound adapters of the {module} module.',
    '{module}.adapter.out.persistence':
      'Persistence of the {module} module: implements the outbound ports.',
    '{module}.adapter.out.persistence.entity':
      'JPA entities of the {module} module. They only exist in this package.',
    '{module}.adapter.out.persistence.jpa': 'Spring Data repositories of the {module} module.',
    '{module}.config': 'Registers the use cases of the {module} module as beans.',
  },
  HEXAGONAL_LAYERED: {
    '': 'Root of the {artifactId} project.',
    architecture: 'Fitness functions: ArchUnit tests that enforce the architecture on every build.',
    domain: 'Domain layer: business rules and model. Plain Java, no Spring, JPA or Lombok.',
    'domain.exceptions':
      'Domain exceptions: the base one and the standard ones (resource not found, conflict, business rule).',
    'domain.model': 'Domain model, grouped by aggregate.',
    'domain.model.{aggregate}': '{displayName} aggregate: its entities, value objects and rules.',
    application: 'Application layer: use cases and ports.',
    'application.exceptions': 'Exceptions of the application layer.',
    'application.port': 'Ports of the application layer.',
    'application.port.in': 'Inbound ports: use cases and queries exposed to the adapters.',
    'application.port.out': 'Outbound ports, implemented by the infrastructure adapters.',
    'application.usecase': 'Implementation of the use cases.',
    infrastructure: 'Infrastructure layer: adapters and Spring configuration.',
    'infrastructure.adapter': 'Adapters that connect the application to the outside world.',
    'infrastructure.adapter.in': 'Inbound adapters.',
    'infrastructure.adapter.in.web': 'REST controllers. They talk to the inbound ports.',
    'infrastructure.adapter.out': 'Outbound adapters.',
    'infrastructure.adapter.out.persistence': 'Persistence: implements the outbound ports.',
    'infrastructure.adapter.out.persistence.entity':
      'JPA entities. They only exist in this package.',
    'infrastructure.adapter.out.persistence.jpa': 'Spring Data repositories.',
    'infrastructure.logging': 'JSON logs: JsonLog writes objects as JSON. Outside the domain.',
    'infrastructure.config':
      'Registers the use cases as beans and holds the remaining configuration.',
  },
};
