package com.rayen.backend.applications;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

/** Every lookup takes the owner's id, so another user's application is never found. */
public interface JobApplicationRepository extends JpaRepository<JobApplication, UUID> {
    List<JobApplication> findAllByUserIdOrderByDateDescCreatedAtDesc(UUID userId);

    Optional<JobApplication> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    @Modifying
    @Query("update JobApplication a set a.cvId = null where a.cvId = :cvId and a.userId = :userId")
    void unlinkCv(UUID cvId, UUID userId);

    @Modifying
    @Query("delete from JobApplication a where a.userId = :userId")
    void deleteAllOwnedBy(UUID userId);
}
