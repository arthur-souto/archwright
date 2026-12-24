export const STARTED = {
  'started.description': 'From the generated project to the first ./mvnw verify.',
  'started.step1.title': 'Generate the project',
  'started.step1.body':
    'On [New project](/projetos/novo), fill in the details, choose the versions and the dependencies and click **Generate project**. The browser downloads a ZIP named after your artifact, such as `pedido-api.zip`.',
  'started.step1.action': 'Create a project',
  'started.step2.title': 'Unzip and enter the folder',
  'started.step2.unix': 'On macOS and Linux, in the terminal:',
  'started.step2.label': 'Unzip the ZIP',
  'started.step2.windows':
    'On Windows, right-click the ZIP and choose **Extract all**, then open the terminal inside the extracted folder.',
  'started.step3.title': 'Have the JDK of the chosen version',
  'started.step3.body':
    'The project compiles with the Java you chose in the form. Check what you have installed:',
  'started.step3.label': 'Check the Java version',
  'started.step3.maven':
    'You do not need to install Maven: the project comes with the Maven Wrapper (`mvnw` and `mvnw.cmd`).',
  'started.step4.title': 'Compile and run the tests',
  'started.step4.label': 'Compile and test',
  'started.step4.body':
    'On Windows, use `mvnw.cmd verify`. The command compiles, runs the tests and the fitness functions. The first time, the Maven Wrapper downloads Maven, so it needs internet.',
  'started.step4.note':
    'If the build breaks with a rule id, such as `FF-ADP-03`, a fitness function is warning you that the architecture was violated. See [Fitness functions](/docs/fitness-functions).',
  'started.step5.title': 'Start the application',
  'started.step5.label': 'Run the application',
  'started.step5.body':
    'If you selected the **Docker Compose** extra, start the local PostgreSQL first. Copy `.env.example` to `.env` and adjust it if needed:',
  'started.step5.dockerLabel': 'Start the local PostgreSQL',
  'started.step6.title': 'Open it in your IDE',
  'started.step6.body':
    'Open the folder as a Maven project (IntelliJ IDEA, VS Code, Eclipse). The generated project `README.md` explains the package structure, the active architecture rules and, if you turned on the banner or JSON logs, how to use them. Each package has a `package-info.java` saying what it is for.',
  'started.help.title': 'If something fails',
  'started.help.release.q': 'Release version error, such as `release version 25 not supported`',
  'started.help.release.a':
    'The installed JDK is older than the chosen Java. Install the JDK of the project version.',
  'started.help.permission.q': '`Permission denied` when running `./mvnw`',
  'started.help.permission.a':
    'Some extraction program removed the execute permission. Run `chmod +x mvnw`.',
  'started.help.maven.q': 'Maven does not download the first time',
  'started.help.maven.a':
    'The Maven Wrapper needs internet on the first run. Check the connection or the proxy.',
  'started.help.database.q': 'The application does not connect to the database',
  'started.help.database.a':
    '`application.yaml` reads the connection from environment variables. Start PostgreSQL and check `.env.example`.',
  'started.help.banner.q': 'I do not see the banner in the console',
  'started.help.banner.a':
    'With JSON logs it is turned off. See [how to show it](/docs/banner#com-logs-json).',
  'started.help.more': 'More answers in [Frequently asked questions](/docs/perguntas-frequentes).',
} as const;
