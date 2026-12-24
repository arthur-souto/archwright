export const STARTED = {
  'started.description': 'Do projeto gerado ao primeiro ./mvnw verify.',
  'started.step1.title': 'Gere o projeto',
  'started.step1.body':
    'Em [Novo projeto](/projetos/novo), preencha os dados, escolha as versões e as dependências e clique em **Gerar projeto**. O navegador baixa um ZIP com o nome do seu artifact, como `pedido-api.zip`.',
  'started.step1.action': 'Criar um projeto',
  'started.step2.title': 'Descompacte e entre na pasta',
  'started.step2.unix': 'No macOS e no Linux, pelo terminal:',
  'started.step2.label': 'Descompactar o ZIP',
  'started.step2.windows':
    'No Windows, clique com o botão direito no ZIP e escolha **Extrair tudo**, e abra o terminal dentro da pasta extraída.',
  'started.step3.title': 'Tenha o JDK da versão escolhida',
  'started.step3.body':
    'O projeto compila com o Java que você escolheu no formulário. Confira o que você tem instalado:',
  'started.step3.label': 'Ver a versão do Java',
  'started.step3.maven':
    'Você não precisa instalar o Maven: o projeto traz o Maven Wrapper (`mvnw` e `mvnw.cmd`).',
  'started.step4.title': 'Compile e rode os testes',
  'started.step4.label': 'Compilar e testar',
  'started.step4.body':
    'No Windows, use `mvnw.cmd verify`. O comando compila, roda os testes e as fitness functions. Na primeira vez o Maven Wrapper baixa o Maven, então precisa de internet.',
  'started.step4.note':
    'Se o build quebrar com o id de uma regra, como `FF-ADP-03`, é uma fitness function avisando que a arquitetura foi violada. Veja [Fitness functions](/docs/fitness-functions).',
  'started.step5.title': 'Suba a aplicação',
  'started.step5.label': 'Rodar a aplicação',
  'started.step5.body':
    'Se você marcou o extra **Docker Compose**, suba o PostgreSQL local antes. Copie o `.env.example` para `.env` e ajuste, se precisar:',
  'started.step5.dockerLabel': 'Subir o PostgreSQL local',
  'started.step6.title': 'Abra na sua IDE',
  'started.step6.body':
    'Abra a pasta como um projeto Maven (IntelliJ IDEA, VS Code, Eclipse). O `README.md` do projeto gerado explica a estrutura de pacotes, as regras de arquitetura ativas e, se você ligou o banner ou os logs JSON, como usá-los. Cada pacote tem um `package-info.java` dizendo para que ele serve.',
  'started.help.title': 'Se algo falhar',
  'started.help.release.q': 'Erro de versão de release, como `release version 25 not supported`',
  'started.help.release.a':
    'O JDK instalado é mais antigo que o Java escolhido. Instale o JDK da versão do projeto.',
  'started.help.permission.q': '`Permission denied` ao rodar `./mvnw`',
  'started.help.permission.a':
    'Algum programa de extração tirou a permissão de execução. Rode `chmod +x mvnw`.',
  'started.help.maven.q': 'O Maven não baixa na primeira vez',
  'started.help.maven.a':
    'O Maven Wrapper precisa de internet na primeira execução. Confira a conexão ou o proxy.',
  'started.help.database.q': 'A aplicação não conecta no banco',
  'started.help.database.a':
    'O `application.yaml` lê a conexão de variáveis de ambiente. Suba o PostgreSQL e confira o `.env.example`.',
  'started.help.banner.q': 'Não vejo o banner no console',
  'started.help.banner.a':
    'Com logs JSON ele fica desligado. Veja [como exibi-lo](/docs/banner#com-logs-json).',
  'started.help.more': 'Mais respostas em [Perguntas frequentes](/docs/perguntas-frequentes).',
} as const;
