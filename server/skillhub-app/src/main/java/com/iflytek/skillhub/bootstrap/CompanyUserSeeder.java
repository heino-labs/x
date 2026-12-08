package com.iflytek.skillhub.bootstrap;

import com.iflytek.skillhub.auth.entity.Role;
import com.iflytek.skillhub.auth.entity.UserRoleBinding;
import com.iflytek.skillhub.auth.local.LocalCredential;
import com.iflytek.skillhub.auth.local.LocalCredentialRepository;
import com.iflytek.skillhub.auth.local.PasswordPolicyValidator;
import com.iflytek.skillhub.auth.repository.RoleRepository;
import com.iflytek.skillhub.auth.repository.UserRoleBindingRepository;
import com.iflytek.skillhub.domain.namespace.GlobalNamespaceMembershipService;
import com.iflytek.skillhub.domain.namespace.Namespace;
import com.iflytek.skillhub.domain.namespace.NamespaceMember;
import com.iflytek.skillhub.domain.namespace.NamespaceMemberRepository;
import com.iflytek.skillhub.domain.namespace.NamespaceRepository;
import com.iflytek.skillhub.domain.namespace.NamespaceRole;
import com.iflytek.skillhub.domain.user.UserAccount;
import com.iflytek.skillhub.domain.user.UserAccountRepository;
import com.iflytek.skillhub.domain.user.UserStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Creates the company's local accounts from a CSV file at startup.
 * <ul>
 *   <li>Columns: {@code username,display_name,email,roles[,position]}. The first line is a header.
 *       {@code roles} is {@code USER}, or platform roles separated by {@code ;}, for example
 *       {@code SKILL_ADMIN;USER_ADMIN}. {@code position} is for people only.</li>
 *   <li>Every account is a member of {@code @global}. A {@code USER} account can read and submit, not review.</li>
 *   <li>A {@code SUPER_ADMIN} account also owns {@code @global}.</li>
 *   <li>An existing username keeps its password and profile, but gets the listed roles that it does not
 *       have yet. The seeder never removes a role.</li>
 *   <li>Passwords come from the environment and must pass the platform password policy.</li>
 * </ul>
 */
@Component
public class CompanyUserSeeder implements ApplicationRunner {

    static final String SUPER_ADMIN = "SUPER_ADMIN";
    static final String USER = "USER";
    private static final Set<String> GRANTABLE_ROLES = Set.of(SUPER_ADMIN, "SKILL_ADMIN", "USER_ADMIN", "AUDITOR");
    private static final Pattern USERNAME_PATTERN = Pattern.compile("^[a-z0-9_]{3,64}$");
    private static final Logger log = LoggerFactory.getLogger(CompanyUserSeeder.class);

    private final String file;
    private final String userPassword;
    private final String adminPassword;
    private final UserAccountRepository users;
    private final LocalCredentialRepository credentials;
    private final RoleRepository roles;
    private final UserRoleBindingRepository roleBindings;
    private final NamespaceRepository namespaces;
    private final NamespaceMemberRepository members;
    private final GlobalNamespaceMembershipService globalMembership;
    private final PasswordPolicyValidator passwordPolicy;
    private final PasswordEncoder passwordEncoder;

    public CompanyUserSeeder(@Value("${skillhub.company-users.file:}") String file,
                             @Value("${skillhub.company-users.user-password:}") String userPassword,
                             @Value("${skillhub.company-users.admin-password:}") String adminPassword,
                             UserAccountRepository users,
                             LocalCredentialRepository credentials,
                             RoleRepository roles,
                             UserRoleBindingRepository roleBindings,
                             NamespaceRepository namespaces,
                             NamespaceMemberRepository members,
                             GlobalNamespaceMembershipService globalMembership,
                             PasswordPolicyValidator passwordPolicy,
                             PasswordEncoder passwordEncoder) {
        this.file = file;
        this.userPassword = userPassword;
        this.adminPassword = adminPassword;
        this.users = users;
        this.credentials = credentials;
        this.roles = roles;
        this.roleBindings = roleBindings;
        this.namespaces = namespaces;
        this.members = members;
        this.globalMembership = globalMembership;
        this.passwordPolicy = passwordPolicy;
        this.passwordEncoder = passwordEncoder;
    }

    record Row(int line, String username, String displayName, String email, Set<String> roles) {
        boolean privileged() {
            return !roles.equals(Set.of(USER));
        }
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        if (file == null || file.isBlank()) {
            return;
        }
        Path path = Path.of(file);
        if (!Files.isRegularFile(path)) {
            log.warn("Company users file {} not found, skipping", path);
            return;
        }
        boolean userPasswordValid = passwordUsable("SKILLHUB_COMPANY_USERS_PASSWORD", userPassword);
        boolean adminPasswordValid = passwordUsable("SKILLHUB_COMPANY_USERS_ADMIN_PASSWORD", adminPassword);

        int created = 0;
        int existing = 0;
        int failed = 0;
        for (Row row : parse(Files.readAllLines(path, StandardCharsets.UTF_8))) {
            boolean admin = row.privileged();
            if (admin && !GRANTABLE_ROLES.containsAll(row.roles())) {
                log.warn("Company users line {}: unknown roles {}, skipping", row.line(), row.roles());
                failed++;
            } else if (!USERNAME_PATTERN.matcher(row.username()).matches()) {
                log.warn("Company users line {}: invalid username '{}', skipping", row.line(), row.username());
                failed++;
            } else if (credentials.existsByUsernameIgnoreCase(row.username())) {
                if (admin) {
                    credentials.findByUsernameIgnoreCase(row.username())
                            .ifPresent(credential -> grantRoles(credential.getUserId(), row.roles()));
                }
                existing++;
            } else if (!(admin ? adminPasswordValid : userPasswordValid)) {
                failed++;
            } else if (row.email() != null && users.findByEmailIgnoreCase(row.email()).isPresent()) {
                log.warn("Company users line {}: email already used by another account, skipping", row.line());
                failed++;
            } else {
                create(row, admin ? adminPassword : userPassword);
                created++;
            }
        }
        log.info("Company users from {}: {} created, {} already present, {} skipped",
                path, created, existing, failed);
    }

    private boolean passwordUsable(String variable, String password) {
        if (password == null || password.isEmpty()) {
            log.warn("{} is not set: accounts that need it are skipped", variable);
            return false;
        }
        List<String> errors = passwordPolicy.validate(password);
        if (!errors.isEmpty()) {
            log.warn("{} fails the password policy ({}): accounts that need it are skipped",
                    variable, errors.getFirst());
            return false;
        }
        return true;
    }

    private void create(Row row, String password) {
        UserAccount user = new UserAccount("usr_" + UUID.randomUUID(), row.displayName(), row.email(), null);
        user.setStatus(UserStatus.ACTIVE);
        user = users.save(user);
        credentials.save(new LocalCredential(user.getId(), row.username(), passwordEncoder.encode(password)));
        if (row.privileged()) {
            grantRoles(user.getId(), row.roles());
        } else {
            globalMembership.ensureMember(user.getId());
        }
    }

    private void grantRoles(String userId, Set<String> wanted) {
        Set<String> held = new LinkedHashSet<>();
        roleBindings.findByUserId(userId).forEach(binding -> held.add(binding.getRole().getCode()));
        for (String code : wanted) {
            if (held.contains(code)) {
                continue;
            }
            Role role = roles.findByCode(code)
                    .orElseThrow(() -> new IllegalStateException("Missing built-in role: " + code));
            roleBindings.save(new UserRoleBinding(userId, role));
            log.info("Company users: granted {} to account {}", code, userId);
        }
        if (!wanted.contains(SUPER_ADMIN)) {
            globalMembership.ensureMember(userId);
            return;
        }
        Namespace global = namespaces.findBySlug("global")
                .orElseThrow(() -> new IllegalStateException("Missing built-in global namespace"));
        NamespaceMember member = members.findByNamespaceIdAndUserId(global.getId(), userId)
                .orElseGet(() -> new NamespaceMember(global.getId(), userId, NamespaceRole.OWNER));
        if (member.getId() == null || member.getRole() != NamespaceRole.OWNER) {
            member.setRole(NamespaceRole.OWNER);
            members.save(member);
        }
    }

    static List<Row> parse(List<String> lines) {
        List<Row> rows = new ArrayList<>();
        for (int i = 1; i < lines.size(); i++) {
            String line = lines.get(i).strip();
            if (line.isEmpty() || line.startsWith("#")) {
                continue;
            }
            String[] cells = line.split(",", -1);
            if (cells.length < 4) {
                log.warn("Company users line {}: expected at least 4 columns, skipping", i + 1);
                continue;
            }
            String email = cells[2].strip().toLowerCase(Locale.ROOT);
            rows.add(new Row(
                    i + 1,
                    cells[0].strip().toLowerCase(Locale.ROOT),
                    cells[1].strip(),
                    email.isEmpty() ? null : email,
                    roles(cells[3])));
        }
        return rows;
    }

    private static Set<String> roles(String cell) {
        Set<String> roles = new LinkedHashSet<>();
        Arrays.stream(cell.split(";"))
                .map(role -> role.strip().toUpperCase(Locale.ROOT))
                .filter(role -> !role.isEmpty())
                .forEach(roles::add);
        return roles.isEmpty() ? Set.of(USER) : roles;
    }
}
