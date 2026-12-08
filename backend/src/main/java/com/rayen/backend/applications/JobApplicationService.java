package com.rayen.backend.applications;

import com.rayen.backend.cv.CvRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** The user's job applications. Every method takes the authenticated user's id and only touches their rows. */
@Service
public class JobApplicationService {
    static final int MAX_APPLICATIONS = 2000;
    public static final Set<String> STATUSES = Set.of("Tailored", "Applied", "Interview", "Offer", "Rejected", "No response");
    public static final Set<String> WORK_MODES = Set.of("On-site", "Hybrid", "Remote");
    public static final Set<String> JOB_TYPES = Set.of("Full-time", "Part-time", "Werkstudent", "Internship", "Mini-job");

    private final JobApplicationRepository applications;
    private final CvRepository cvs;

    public JobApplicationService(JobApplicationRepository applications, CvRepository cvs) {
        this.applications = applications;
        this.cvs = cvs;
    }

    /** The values of one application; blank strings are stored as null. */
    public record Fields(UUID cvId, String company, String position, String location, String workMode,
                         String jobType, String jobUrl, LocalDate date, String status, String notes) {}

    public List<JobApplication> list(UUID userId) {
        return applications.findAllByUserIdOrderByDateDescCreatedAtDesc(userId);
    }

    @Transactional
    public JobApplication create(UUID userId, Fields fields) {
        if (applications.countByUserId(userId) >= MAX_APPLICATIONS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have reached the limit of applications.");
        }
        return applications.saveAndFlush(apply(userId, new JobApplication(userId), fields));
    }

    /** Called when a tailored CV is saved; unknown or invalid values are simply left empty. */
    @Transactional
    public void createForTailoredCv(UUID userId, UUID cvId, String company, String position, String location,
                                    String workMode, String jobType, String jobUrl) {
        if (applications.countByUserId(userId) >= MAX_APPLICATIONS) return;
        var application = new JobApplication(userId);
        application.setCvId(cvId);
        application.setCompany(clip(company, 120));
        application.setPosition(clip(position, 160));
        application.setLocation(clip(location, 120));
        application.setWorkMode(WORK_MODES.contains(workMode) ? workMode : null);
        application.setJobType(JOB_TYPES.contains(jobType) ? jobType : null);
        application.setJobUrl(isWebLink(jobUrl) ? clip(jobUrl, 1000) : null);
        applications.saveAndFlush(application);
    }

    @Transactional
    public JobApplication update(UUID userId, UUID id, Fields fields) {
        return applications.saveAndFlush(apply(userId, find(userId, id), fields));
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        applications.delete(find(userId, id));
    }

    private JobApplication find(UUID userId, UUID id) {
        return applications.findByIdAndUserId(id, userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found."));
    }

    private JobApplication apply(UUID userId, JobApplication application, Fields f) {
        String status = f.status() == null || f.status().isBlank() ? "Tailored" : f.status();
        if (!STATUSES.contains(status)) throw invalid();
        String workMode = clip(f.workMode(), 20);
        String jobType = clip(f.jobType(), 20);
        if (workMode != null && !WORK_MODES.contains(workMode)) throw invalid();
        if (jobType != null && !JOB_TYPES.contains(jobType)) throw invalid();
        String jobUrl = clip(f.jobUrl(), 1000);
        // Only web links, so a stored value can never become a javascript: link in the table.
        if (jobUrl != null && !isWebLink(jobUrl)) throw invalid();
        // A CV of another user looks exactly like a missing one.
        if (f.cvId() != null && cvs.findByIdAndUserId(f.cvId(), userId).isEmpty()) throw invalid();

        application.setCvId(f.cvId());
        application.setCompany(clip(f.company(), 120));
        application.setPosition(clip(f.position(), 160));
        application.setLocation(clip(f.location(), 120));
        application.setWorkMode(workMode);
        application.setJobType(jobType);
        application.setJobUrl(jobUrl);
        application.setDate(f.date() == null ? LocalDate.now() : f.date());
        application.setStatus(status);
        application.setNotes(clip(f.notes(), 5000));
        return application;
    }

    static boolean isWebLink(String url) {
        return url != null && url.strip().matches("(?i)https?://\\S+");
    }

    private static String clip(String value, int max) {
        if (value == null || value.isBlank()) return null;
        String stripped = value.strip();
        return stripped.length() > max ? stripped.substring(0, max) : stripped;
    }

    private static ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "That request is not valid.");
    }
}
