package io.github.arthursouto.archwright.api.architecture;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

@AnalyzeClasses(
        packages = "io.github.arthursouto.archwright.api",
        importOptions = ImportOption.DoNotIncludeTests.class)
class ApiArchitectureTest {

    private static final String ROOT = "io.github.arthursouto.archwright.api";
    private static final String ENGINE = "io.github.arthursouto.archwright.engine";

    @ArchTest
    static final ArchRule applicationNaoDependeDeAdapterNemConfig =
            noClasses().that().resideInAPackage(ROOT + ".application..")
                    .should().dependOnClassesThat().resideInAnyPackage(ROOT + ".adapter..", ROOT + ".config..")
                    .as("AW-FF-10: application não depende de adapter nem de config");

    @ArchTest
    static final ArchRule applicationNaoConheceSpringHttpNemEngine =
            noClasses().that().resideInAPackage(ROOT + ".application..")
                    .should().dependOnClassesThat().resideInAnyPackage(
                            "org.springframework..", "jakarta.servlet..", "io.swagger..", "tools.jackson..",
                            "com.fasterxml.jackson..", ENGINE + "..")
                    .as("AW-FF-11: application não conhece Spring, HTTP, OpenAPI, Jackson nem o engine");

    @ArchTest
    static final ArchRule adaptersNaoDependemDeConfig =
            noClasses().that().resideInAPackage(ROOT + ".adapter..")
                    .should().dependOnClassesThat().resideInAPackage(ROOT + ".config..")
                    .as("AW-FF-12: adapters não dependem de config");

    @ArchTest
    static final ArchRule adapterDeEntradaNaoConheceAdapterDeSaida =
            noClasses().that().resideInAPackage(ROOT + ".adapter.in..")
                    .should().dependOnClassesThat().resideInAPackage(ROOT + ".adapter.out..")
                    .as("AW-FF-13: adapter de entrada não conhece o de saída");

    @ArchTest
    static final ArchRule adapterDeSaidaNaoConheceAdapterDeEntrada =
            noClasses().that().resideInAPackage(ROOT + ".adapter.out..")
                    .should().dependOnClassesThat().resideInAPackage(ROOT + ".adapter.in..")
                    .as("AW-FF-13: adapter de saída não conhece o de entrada");

    @ArchTest
    static final ArchRule soAdapterDeSaidaDoEngineEConfigUsamOEngine =
            noClasses().that().resideOutsideOfPackages(ROOT + ".adapter.out.engine..", ROOT + ".config..")
                    .should().dependOnClassesThat().resideInAPackage(ENGINE + "..")
                    .as("AW-FF-14: só adapter.out.engine e config usam o engine");

    @ArchTest
    static final ArchRule engineSoPelasPortasDeEntradaEPeloConfig =
            noClasses().that().resideInAnyPackage(ROOT + ".adapter.out.engine..", ROOT + ".config..")
                    .should().dependOnClassesThat().resideInAnyPackage(
                            ENGINE + ".domain..", ENGINE + ".adapter..", ENGINE + ".application.usecase..",
                            ENGINE + ".application.port.out..")
                    .as("AW-FF-14: do engine, só application.port.in e config");

    @ArchTest
    static final ArchRule adapterDeEntradaNaoUsaOEngine =
            noClasses().that().resideInAPackage(ROOT + ".adapter.in..")
                    .should().dependOnClassesThat().resideInAPackage(ENGINE + "..")
                    .as("AW-FF-14: adapter de entrada não usa o engine");

    @ArchTest
    static final ArchRule portasSaoInterfacesRecordsOuEnums =
            classes().that().resideInAnyPackage(ROOT + ".application.port.in..", ROOT + ".application.port.out..")
                    .and().areNotNestedClasses()
                    .should().beInterfaces().orShould().beRecords().orShould().beEnums()
                    .as("AW-FF-15: portas são interfaces, records ou enums");

    @ArchTest
    static final ArchRule casosDeUsoSaoFinais =
            classes().that().resideInAPackage(ROOT + ".application.usecase..")
                    .should().haveModifier(com.tngtech.archunit.core.domain.JavaModifier.FINAL)
                    .as("AW-FF-15: casos de uso são classes finais");

    @ArchTest
    static final ArchRule applicationNaoConheceArquivos =
            noClasses().that().resideInAPackage(ROOT + ".application..")
                    .should().dependOnClassesThat().resideInAnyPackage("java.nio.file..", "java.io..")
                    .as("AW-FF-17: application não conhece Path, arquivos nem fluxos de E/S");

    @ArchTest
    static final ArchRule semCiclosEntrePacotes =
            slices().matching(ROOT + ".(*)..").should().beFreeOfCycles()
                    .as("AW-FF-16: sem ciclos entre pacotes");
}
