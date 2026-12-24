export const PREVIEW_RESPONSE = {
  files: [
    { path: 'pom.xml', lines: 120, description: '' },
    { path: 'README.md', lines: 80, description: '' },
    { path: 'src/main/resources/application.yml', lines: 12, description: '' },
    {
      path: 'src/main/java/com/acme/pedidoapi/domain/package-info.java',
      lines: 4,
      description: 'Regras de negócio, sem framework.',
    },
    {
      path: 'src/main/java/com/acme/pedidoapi/domain/model/Pedido.java',
      lines: 18,
      description: '',
    },
    {
      path: 'src/main/java/com/acme/pedidoapi/application/package-info.java',
      lines: 4,
      description: 'Casos de uso e portas.',
    },
    {
      path: 'src/main/java/com/acme/pedidoapi/infrastructure/package-info.java',
      lines: 4,
      description: 'Adapters de entrada e saída.',
    },
  ],
  dependencies: [
    {
      id: 'web',
      groupId: 'org.springframework.boot',
      artifactId: 'spring-boot-starter-web',
      version: null,
      scope: 'compile',
    },
  ],
  fitnessRules: [
    {
      id: 'FF-LAY-01',
      testClass: 'HexagonalLayersTest',
      description: 'Dependências só no sentido adapter/infrastructure → application → domain.',
    },
  ],
  warnings: [{ code: 'TRACING_WITHOUT_ENTRYPOINT', params: {} }],
  banner: '#####\n# T #\n#####\n\npedido-api :: Spring Boot 4.2.1\n',
  bannerHiddenByJsonLogs: false,
};

export const VALIDATION_BODY = {
  type: 'about:blank',
  title: 'Projeto inválido',
  status: 400,
  detail: 'O pedido tem 2 violações.',
  code: 'VALIDATION_FAILED',
  violations: [
    { code: 'INVALID_GROUP_ID', field: 'groupId', params: {} },
    { code: 'INVALID_ARTIFACT_ID', field: 'artifactId', params: {} },
  ],
};

export function historyEntry(id: string, artifactId: string, dependencies: string[]): object {
  return {
    id,
    createdAt: '2026-12-22T15:30:00.000Z',
    fileCount: 42,
    choices: {
      artifactId,
      groupId: 'com.acme',
      basePackage: '',
      description: '',
      architectureStyle: 'HEXAGONAL_LAYERED',
      modules: [],
      bootVersion: '4.2.1',
      javaVersion: '25',
      kit: 'NONE',
      dependencies,
      extras: [],
      fitnessFunctions: true,
      bannerText: '',
    },
  };
}
