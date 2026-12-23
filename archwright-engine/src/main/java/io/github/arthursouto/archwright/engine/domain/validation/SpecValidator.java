package io.github.arthursouto.archwright.engine.domain.validation;

import io.github.arthursouto.archwright.engine.domain.kit.Kits;
import io.github.arthursouto.archwright.engine.domain.model.Architecture;
import io.github.arthursouto.archwright.engine.domain.model.BannerText;
import io.github.arthursouto.archwright.engine.domain.model.Catalog;
import io.github.arthursouto.archwright.engine.domain.model.DependencyId;
import io.github.arthursouto.archwright.engine.domain.model.ExtraId;
import io.github.arthursouto.archwright.engine.domain.model.JavaVersion;
import io.github.arthursouto.archwright.engine.domain.model.KitId;
import io.github.arthursouto.archwright.engine.domain.model.ProjectIdentity;
import io.github.arthursouto.archwright.engine.domain.model.ProjectSpec;
import io.github.arthursouto.archwright.engine.domain.style.ArchitectureStyles;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

public final class SpecValidator {

    private static final DependencyId LOGS_JSON = new DependencyId("logs-json");

    private final IdentityValidator identityValidator;
    private final StyleValidator styleValidator;
    private final BootValidator bootValidator;
    private final JavaValidator javaValidator;
    private final KitValidator kitValidator;
    private final DependencyValidator dependencyValidator;
    private final ExtraValidator extraValidator;

    public SpecValidator(Catalog catalog, ArchitectureStyles styles, Kits kits, Clock clock) {
        this.identityValidator = new IdentityValidator();
        this.styleValidator = new StyleValidator(styles);
        this.bootValidator = new BootValidator(catalog, clock);
        this.javaValidator = new JavaValidator();
        this.kitValidator = new KitValidator(kits);
        this.dependencyValidator = new DependencyValidator(catalog);
        this.extraValidator = new ExtraValidator(catalog);
    }

    public ValidationResult validate(ProjectDraft draft) {
        Checked<ProjectIdentity> identity = identityValidator.validate(draft);
        Checked<Architecture> architecture = styleValidator.validate(draft);
        Checked<ResolvedBoot> boot = bootValidator.validate(draft);
        Checked<JavaVersion> java = javaValidator.validate(draft, boot);
        Checked<KitId> kit = kitValidator.validate(draft);
        Checked<List<DependencyId>> dependencies = dependencyValidator.validate(draft, boot);
        Checked<List<ExtraId>> extras = extraValidator.validate(draft, dependencies);
        Checked<BannerText> banner = checkBanner(draft.bannerText());

        if (!Checked.allValid(identity, architecture, boot, java, kit, dependencies, extras, banner)) {
            return new ValidationResult.Invalid(
                    Checked.violationsOf(identity, architecture, boot, java, kit, dependencies, extras, banner));
        }

        ProjectSpec spec = new ProjectSpec(
                identity.value(),
                architecture.value(),
                boot.value().version(),
                java.value(),
                kit.value(),
                dependencies.value(),
                extras.value(),
                draft.fitnessFunctions(),
                banner.value());

        return new ValidationResult.Valid(spec, Stream.concat(
                Checked.warningsOf(boot, java, dependencies).stream(),
                bannerWarnings(banner.value(), dependencies.value()).stream()).toList());
    }

    /** BR-006: trim antes de validar; só espaços vale como vazio (sem banner). */
    private Checked<BannerText> checkBanner(String raw) {
        return BannerText.parse(raw)
                .map(Checked::valid)
                .orElseGet(() -> Checked.invalid(Violation.of(
                        ViolationCode.INVALID_BANNER_TEXT, "bannerText", "max", String.valueOf(BannerText.MAX_LENGTH))));
    }

    /** BR-057: com logs JSON o banner não aparece no console. */
    private List<Warning> bannerWarnings(BannerText banner, List<DependencyId> dependencies) {
        return !banner.isEmpty() && dependencies.contains(LOGS_JSON)
                ? List.of(new Warning(WarningCode.BANNER_HIDDEN_BY_JSON_LOGS, Map.of()))
                : List.of();
    }
}
