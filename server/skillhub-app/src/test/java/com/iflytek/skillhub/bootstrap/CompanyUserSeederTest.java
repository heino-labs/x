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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CompanyUserSeederTest {

    private static final String USER_PASSWORD = "Shared@2026";
    private static final String ADMIN_PASSWORD = "Admin@2026x";

    @Mock private UserAccountRepository users;
    @Mock private LocalCredentialRepository credentials;
    @Mock private RoleRepository roles;
    @Mock private UserRoleBindingRepository roleBindings;
    @Mock private NamespaceRepository namespaces;
    @Mock private NamespaceMemberRepository members;
    @Mock private GlobalNamespaceMembershipService globalMembership;
    @Mock private PasswordEncoder passwordEncoder;

    @TempDir Path dir;

    private CompanyUserSeeder seeder(Path file, String userPassword) {
        return new CompanyUserSeeder(file.toString(), userPassword, ADMIN_PASSWORD, users, credentials, roles,
                roleBindings, namespaces, members, globalMembership, new PasswordPolicyValidator(), passwordEncoder);
    }

    private Path csv(String... rows) throws Exception {
        Path file = dir.resolve("users.csv");
        Files.write(file, List.of(rows), StandardCharsets.UTF_8);
        return file;
    }

    private void run(CompanyUserSeeder seeder) throws Exception {
        seeder.run(new DefaultApplicationArguments(new String[0]));
    }

    @Test
    void createsMemberAccountsWithoutReviewRights() throws Exception {
        Path file = csv("username,display_name,email,role,position",
                "tuannv,Ngô Văn Tuấn,tuannv@example.com,USER,BA");
        when(users.save(any(UserAccount.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(passwordEncoder.encode(USER_PASSWORD)).thenReturn("hash");

        run(seeder(file, USER_PASSWORD));

        ArgumentCaptor<UserAccount> user = ArgumentCaptor.forClass(UserAccount.class);
        verify(users).save(user.capture());
        assertEquals("Ngô Văn Tuấn", user.getValue().getDisplayName());
        assertEquals("tuannv@example.com", user.getValue().getEmail());
        assertEquals(UserStatus.ACTIVE, user.getValue().getStatus());

        ArgumentCaptor<LocalCredential> credential = ArgumentCaptor.forClass(LocalCredential.class);
        verify(credentials).save(credential.capture());
        assertEquals("tuannv", credential.getValue().getUsername());
        assertEquals("hash", credential.getValue().getPasswordHash());

        verify(globalMembership).ensureMember(user.getValue().getId());
        verify(roleBindings, never()).save(any());
        verify(members, never()).save(any());
    }

    @Test
    void givesSuperAdminRoleAndGlobalOwnershipToAdminRows() throws Exception {
        Path file = csv("username,display_name,email,role", "batd,Trần Duy Ba,batd@example.com,SUPER_ADMIN");
        Role superAdmin = new Role();
        setField(superAdmin, "code", "SUPER_ADMIN");
        Namespace global = new Namespace("global", "Global", "system");
        setField(global, "id", 1L);
        when(users.save(any(UserAccount.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(passwordEncoder.encode(ADMIN_PASSWORD)).thenReturn("admin-hash");
        when(roles.findByCode("SUPER_ADMIN")).thenReturn(Optional.of(superAdmin));
        when(namespaces.findBySlug("global")).thenReturn(Optional.of(global));

        run(seeder(file, USER_PASSWORD));

        ArgumentCaptor<UserRoleBinding> binding = ArgumentCaptor.forClass(UserRoleBinding.class);
        verify(roleBindings).save(binding.capture());
        assertEquals("SUPER_ADMIN", binding.getValue().getRole().getCode());
        ArgumentCaptor<NamespaceMember> member = ArgumentCaptor.forClass(NamespaceMember.class);
        verify(members).save(member.capture());
        assertEquals(NamespaceRole.OWNER, member.getValue().getRole());
        verify(globalMembership, never()).ensureMember(anyString());
    }

    @Test
    void neverChangesAnExistingMemberAccount() throws Exception {
        Path file = csv("username,display_name,email,role", "tuannv,Ngô Văn Tuấn,tuannv@example.com,USER");
        when(credentials.existsByUsernameIgnoreCase("tuannv")).thenReturn(true);

        run(seeder(file, USER_PASSWORD));

        verify(users, never()).save(any());
        verify(credentials, never()).save(any());
        verify(roleBindings, never()).save(any());
        verify(members, never()).save(any());
    }

    @Test
    void promotesAnExistingAccountMarkedAsAdminAndKeepsItsPassword() throws Exception {
        Path file = csv("username,display_name,email,role", "batd,Trần Duy Ba,batd@example.com,SUPER_ADMIN");
        Role superAdmin = new Role();
        setField(superAdmin, "code", "SUPER_ADMIN");
        Namespace global = new Namespace("global", "Global", "system");
        setField(global, "id", 1L);
        NamespaceMember member = new NamespaceMember(1L, "usr_existing", NamespaceRole.MEMBER);
        setField(member, "id", 9L);
        when(credentials.existsByUsernameIgnoreCase("batd")).thenReturn(true);
        when(credentials.findByUsernameIgnoreCase("batd"))
                .thenReturn(Optional.of(new LocalCredential("usr_existing", "batd", "own-hash")));
        when(roleBindings.findByUserId("usr_existing")).thenReturn(List.of());
        when(roles.findByCode("SUPER_ADMIN")).thenReturn(Optional.of(superAdmin));
        when(namespaces.findBySlug("global")).thenReturn(Optional.of(global));
        when(members.findByNamespaceIdAndUserId(1L, "usr_existing")).thenReturn(Optional.of(member));

        run(seeder(file, USER_PASSWORD));

        ArgumentCaptor<UserRoleBinding> binding = ArgumentCaptor.forClass(UserRoleBinding.class);
        verify(roleBindings).save(binding.capture());
        assertEquals("usr_existing", binding.getValue().getUserId());
        assertEquals("SUPER_ADMIN", binding.getValue().getRole().getCode());
        verify(members).save(member);
        assertEquals(NamespaceRole.OWNER, member.getRole());
        verify(credentials, never()).save(any());
        verify(users, never()).save(any());
    }

    @Test
    void grantsListedRolesToAnExistingAccountWithoutGlobalOwnership() throws Exception {
        Path file = csv("username,display_name,email,roles", "batd,Trần Duy Ba,batd@example.com,SKILL_ADMIN;USER_ADMIN");
        Role skillAdmin = new Role();
        setField(skillAdmin, "code", "SKILL_ADMIN");
        Role userAdmin = new Role();
        setField(userAdmin, "code", "USER_ADMIN");
        when(credentials.existsByUsernameIgnoreCase("batd")).thenReturn(true);
        when(credentials.findByUsernameIgnoreCase("batd"))
                .thenReturn(Optional.of(new LocalCredential("usr_existing", "batd", "own-hash")));
        when(roleBindings.findByUserId("usr_existing")).thenReturn(List.of(new UserRoleBinding("usr_existing", skillAdmin)));
        when(roles.findByCode("USER_ADMIN")).thenReturn(Optional.of(userAdmin));

        run(seeder(file, USER_PASSWORD));

        ArgumentCaptor<UserRoleBinding> binding = ArgumentCaptor.forClass(UserRoleBinding.class);
        verify(roleBindings).save(binding.capture());
        assertEquals("USER_ADMIN", binding.getValue().getRole().getCode());
        verify(globalMembership).ensureMember("usr_existing");
        verify(members, never()).save(any());
        verify(credentials, never()).save(any());
    }

    @Test
    void skipsRowsWithUnknownRoles() throws Exception {
        Path file = csv("username,display_name,email,roles", "batd,Trần Duy Ba,batd@example.com,ADMIN");

        run(seeder(file, USER_PASSWORD));

        verify(users, never()).save(any());
        verify(roleBindings, never()).save(any());
    }

    @Test
    void skipsAccountsWhenThePasswordFailsThePolicy() throws Exception {
        Path file = csv("username,display_name,email,role", "tuannv,Ngô Văn Tuấn,tuannv@example.com,USER");
        lenient().when(credentials.existsByUsernameIgnoreCase(anyString())).thenReturn(false);

        run(seeder(file, "LH@456"));

        verify(users, never()).save(any());
        verify(credentials, never()).save(any());
    }

    @Test
    void doesNothingWhenNoFileIsConfigured() throws Exception {
        new CompanyUserSeeder("", USER_PASSWORD, ADMIN_PASSWORD, users, credentials, roles, roleBindings,
                namespaces, members, globalMembership, new PasswordPolicyValidator(), passwordEncoder)
                .run(new DefaultApplicationArguments(new String[0]));

        verify(users, never()).save(any());
    }

    @Test
    void parsesTheCommittedExampleFile() throws Exception {
        Path example = Path.of("../../seed/company-users.example.csv");
        List<CompanyUserSeeder.Row> rows = CompanyUserSeeder.parse(Files.readAllLines(example, StandardCharsets.UTF_8));
        assertEquals(java.util.Set.of("SKILL_ADMIN", "USER_ADMIN"), rows.getFirst().roles());
        assertEquals(java.util.Set.of("USER"), rows.get(1).roles());
        rows.forEach(row -> assertEquals(true, row.username().matches("^[a-z0-9_]{3,64}$")));
    }

    private static void setField(Object target, String name, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(name);
        field.setAccessible(true);
        field.set(target, value);
    }
}
