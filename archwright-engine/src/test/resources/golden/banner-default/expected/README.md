# catalogo

Projeto gerado pelo [Archwright](https://github.com/arthur-souto/archwright), com a arquitetura montada desde o primeiro commit.

## Resumo

| | |
|---|---|
| Arquitetura | Hexagonal em camadas |
| Spring Boot | 3.5.16 |
| Java | 21 |
| Kit de dependências | Nenhuma |
| Pacote base | `br.com.exemplo.catalogo` |

## Estrutura de pacotes


Cada pacote tem um `package-info.java` explicando a responsabilidade dele.

## Como rodar

```shell
./mvnw spring-boot:run
```

Para compilar e testar:

```shell
./mvnw verify
```

## Banner

O banner exibido na inicialização vem de `src/main/resources/banner.txt`: para trocá-lo, basta editar esse arquivo (ou apagá-lo, para voltar ao banner padrão do Spring). `${spring-boot.version}` é trocado pela versão do Spring Boot na hora de exibir.
