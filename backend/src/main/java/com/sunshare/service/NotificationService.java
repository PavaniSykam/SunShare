package com.sunshare.service;

import com.sunshare.dto.PagedResponse;
import com.sunshare.dto.notification.NotificationDto;
import com.sunshare.dto.notification.UnreadCountDto;
import com.sunshare.entity.EnergyReading;
import com.sunshare.entity.Notification;
import com.sunshare.entity.ReviewDecision;
import com.sunshare.entity.User;
import com.sunshare.exception.ForbiddenOperationException;
import com.sunshare.exception.ResourceNotFoundException;
import com.sunshare.repository.NotificationRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages in-app notifications triggered by coordinator reading review decisions.
 */
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final CurrentUserService currentUserService;

    public NotificationService(
            NotificationRepository notificationRepository,
            CurrentUserService currentUserService) {
        this.notificationRepository = notificationRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public void notifyReadingReviewed(EnergyReading reading, ReviewDecision decision, String comment) {
        String sourceName = reading.getInstallation() != null
                ? reading.getInstallation().getName()
                : reading.getMemberMeter().getLabel();
        String period = String.format("%d-%02d", reading.getPeriodYear(), reading.getPeriodMonth());

        String title = decision == ReviewDecision.APPROVED
                ? "Energy reading approved (" + period + ")"
                : "Energy reading rejected (" + period + ")";

        StringBuilder msg = new StringBuilder();
        msg.append("Your reading for ").append(sourceName).append(" (").append(period).append(") was ")
                .append(decision.name()).append(".");
        if (comment != null && !comment.isBlank()) {
            msg.append(" Coordinator comment: ").append(comment.trim());
        }

        Notification notification = new Notification();
        notification.setRecipient(reading.getSubmittedBy());
        notification.setRelatedReading(reading);
        notification.setTitle(title);
        notification.setMessage(msg.toString());
        notification.setRead(false);
        notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationDto> listMyNotifications(int page, int size) {
        return listMyNotifications(false, page, size);
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationDto> listMyNotifications(boolean unreadOnly, int page, int size) {
        User currentUser = currentUserService.getCurrentUser();
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        Page<Notification> rawPage = unreadOnly
                ? notificationRepository.findByRecipientIdAndReadFalseOrderByCreatedAtDesc(currentUser.getId(), pageable)
                : notificationRepository.findByRecipientIdOrderByCreatedAtDesc(currentUser.getId(), pageable);
        return PagedResponse.from(rawPage.map(NotificationDto::from));
    }

    @Transactional(readOnly = true)
    public UnreadCountDto getUnreadCount() {
        User currentUser = currentUserService.getCurrentUser();
        return new UnreadCountDto(notificationRepository.countByRecipientIdAndReadFalse(currentUser.getId()));
    }

    @Transactional
    public NotificationDto markAsRead(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with id: " + id));
        if (!notification.getRecipient().getId().equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You can only update your own notifications");
        }
        notification.setRead(true);
        return NotificationDto.from(notificationRepository.save(notification));
    }

    @Transactional
    public UnreadCountDto markAllAsRead() {
        User currentUser = currentUserService.getCurrentUser();
        notificationRepository.markAllAsReadByRecipientId(currentUser.getId());
        return new UnreadCountDto(0L);
    }
}
