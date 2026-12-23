package io.github.arthursouto.archwright.api.adapter.out.engine;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.stream.Stream;

final class TemporaryDirectory implements AutoCloseable {

    private static final Logger LOG = LoggerFactory.getLogger(TemporaryDirectory.class);

    private final Path path;

    private TemporaryDirectory(Path path) {
        this.path = path;
    }

    static TemporaryDirectory createIn(Path parent) throws IOException {
        return new TemporaryDirectory(Files.createTempDirectory(parent, "zip-"));
    }

    Path path() {
        return path;
    }

    @Override
    public void close() {
        try (Stream<Path> tree = Files.walk(path)) {
            tree.sorted(Comparator.reverseOrder()).forEach(TemporaryDirectory::delete);
        } catch (IOException failure) {
            LOG.warn("Não foi possível apagar a pasta temporária de uma geração", failure);
        }
    }

    private static void delete(Path entry) {
        try {
            Files.deleteIfExists(entry);
        } catch (IOException failure) {
            LOG.warn("Não foi possível apagar um arquivo temporário de uma geração", failure);
        }
    }
}
